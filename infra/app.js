const path = require('node:path');
const cdk = require('aws-cdk-lib');
const s3 = require('aws-cdk-lib/aws-s3');
const cloudfront = require('aws-cdk-lib/aws-cloudfront');
const origins = require('aws-cdk-lib/aws-cloudfront-origins');
const deploy = require('aws-cdk-lib/aws-s3-deployment');
const route53 = require('aws-cdk-lib/aws-route53');
const targets = require('aws-cdk-lib/aws-route53-targets');
const acm = require('aws-cdk-lib/aws-certificatemanager');
const lambda = require('aws-cdk-lib/aws-lambda');
const logs = require('aws-cdk-lib/aws-logs');
const dynamodb = require('aws-cdk-lib/aws-dynamodb');
const ses = require('aws-cdk-lib/aws-ses');
const iam = require('aws-cdk-lib/aws-iam');
const apigw = require('aws-cdk-lib/aws-apigatewayv2');
const apigwIntegrations = require('aws-cdk-lib/aws-apigatewayv2-integrations');
const cloudwatch = require('aws-cdk-lib/aws-cloudwatch');
const cwActions = require('aws-cdk-lib/aws-cloudwatch-actions');
const sns = require('aws-cdk-lib/aws-sns');
const subs = require('aws-cdk-lib/aws-sns-subscriptions');
const app = new cdk.App();
const env = { account: '854656252703', region: 'us-east-1' };
const dns = new cdk.Stack(app, 'ValidCompanyDns', { env });
const zone = new route53.PublicHostedZone(dns, 'Zone', { zoneName: 'valid.company', comment: 'Valid public website DNS; domain registered at Squarespace' });
// Preserve the Squarespace zone's existing "no outbound mail" SPF policy.
new route53.TxtRecord(dns, 'Spf', { zone, values: ['v=spf1 -all'] });
new route53.TxtRecord(dns, 'Dmarc', { zone, recordName: '_dmarc', values: ['v=DMARC1; p=reject; sp=reject; adkim=s; aspf=s'] });
new cdk.CfnOutput(dns, 'NameServers', { value: cdk.Fn.join(', ', zone.hostedZoneNameServers) });
new cdk.CfnOutput(dns, 'HostedZoneId', { value: zone.hostedZoneId });
const site = new cdk.Stack(app, 'ValidCompanySite', { env });
const customDomain = [true, 'true'].includes(app.node.tryGetContext('customDomain'));
const bucket = new s3.Bucket(site, 'Site', {
  blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL, enforceSSL: true,
  removalPolicy: cdk.RemovalPolicy.DESTROY, autoDeleteObjects: true,
});
const certificate = customDomain ? new acm.Certificate(site, 'Certificate', {
  domainName: 'valid.company', subjectAlternativeNames: ['www.valid.company'], validation: acm.CertificateValidation.fromDns(zone),
}) : undefined;
const headers = new cloudfront.ResponseHeadersPolicy(site, 'Headers', {
  securityHeadersBehavior: {
    contentTypeOptions: { override: true },
    frameOptions: { frameOption: cloudfront.HeadersFrameOption.DENY, override: true },
    referrerPolicy: { referrerPolicy: cloudfront.HeadersReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN, override: true },
    strictTransportSecurity: { accessControlMaxAge: cdk.Duration.days(365), includeSubdomains: true, override: true },
  },
});

// ---- Contact form: HTTP API (throttled) -> one Lambda (concurrency 1) -> DynamoDB counters + SES email. Built to cost about nothing and to be hard to run up.
const CONTACT_TO = ['io@giuliovaccari.it', 'dardanopietro@libero.it', 'matteo.lisciandro@gmail.com'];          // who receives enquiries; in the SES sandbox each address must be verified (an email arrives once after deploy)
const CONTACT_FROM = 'Valid website <website@valid.company>';
const domainIdentity = new ses.EmailIdentity(site, 'MailDomain', { identity: ses.Identity.publicHostedZone(zone) });   // adds the DKIM records to the zone
const recipientIdentities = CONTACT_TO.map((address, i) => new ses.EmailIdentity(site, `Recipient${i}`, { identity: ses.Identity.email(address) }));
const limits = new dynamodb.Table(site, 'ContactLimits', {
  partitionKey: { name: 'pk', type: dynamodb.AttributeType.STRING }, billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
  timeToLiveAttribute: 'ttl', removalPolicy: cdk.RemovalPolicy.DESTROY,
});
const contactFn = new lambda.Function(site, 'ContactFn', {
  runtime: lambda.Runtime.NODEJS_22_X, architecture: lambda.Architecture.ARM_64, handler: 'index.handler', code: lambda.Code.fromAsset(path.join(__dirname, 'contact')),
  memorySize: 128, timeout: cdk.Duration.seconds(8), reservedConcurrentExecutions: 1,            // never more than one at a time
  logGroup: new logs.LogGroup(site, 'ContactLogs', { retention: logs.RetentionDays.TWO_WEEKS, removalPolicy: cdk.RemovalPolicy.DESTROY }),
  environment: { TABLE: limits.tableName, FROM: CONTACT_FROM, TO: CONTACT_TO.join(','), DAILY_CAP: '25', IP_HOURLY_CAP: '3', IP_DAILY_CAP: '5' },
});
limits.grant(contactFn, 'dynamodb:UpdateItem', 'dynamodb:PutItem');
contactFn.addToRolePolicy(new iam.PolicyStatement({ actions: ['ses:SendEmail'], resources: [`arn:aws:ses:${env.region}:${env.account}:identity/*`] }));
const api = new apigw.HttpApi(site, 'ContactApi', { apiName: 'valid-contact', createDefaultStage: true });
api.addRoutes({ path: '/api/contact', methods: [apigw.HttpMethod.POST], integration: new apigwIntegrations.HttpLambdaIntegration('Contact', contactFn) });
api.defaultStage.node.defaultChild.defaultRouteSettings = { throttlingRateLimit: 1, throttlingBurstLimit: 2 };   // over ~1 request a second is refused before it reaches the Lambda
const alerts = new sns.Topic(site, 'ContactAlerts'); ['io@giuliovaccari.it'].forEach(address => alerts.addSubscription(new subs.EmailSubscription(address)));   // abuse alarm goes to one person only
new cloudwatch.Alarm(site, 'ContactBusy', {
  metric: contactFn.metricInvocations({ period: cdk.Duration.hours(1), statistic: 'Sum' }), threshold: 40, evaluationPeriods: 1, treatMissingData: cloudwatch.TreatMissingData.NOT_BREACHING,
  alarmDescription: 'The contact form Lambda ran more than 40 times in an hour: probably abuse',
}).addAlarmAction(new cwActions.SnsAction(alerts));
const distribution = new cloudfront.Distribution(site, 'Distribution', {
  ...(certificate ? { certificate, domainNames: ['valid.company', 'www.valid.company'] } : {}),
  defaultRootObject: 'index.html', priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
  defaultBehavior: {
    origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
    viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
    responseHeadersPolicy: headers, compress: true,
  },
  additionalBehaviors: {   // same origin as the page, so the form needs no CORS
    '/api/*': {
      origin: new origins.HttpOrigin(cdk.Fn.select(2, cdk.Fn.split('/', api.apiEndpoint))), viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.HTTPS_ONLY,
      allowedMethods: cloudfront.AllowedMethods.ALLOW_ALL, cachePolicy: cloudfront.CachePolicy.CACHING_DISABLED, originRequestPolicy: cloudfront.OriginRequestPolicy.ALL_VIEWER_EXCEPT_HOST_HEADER,
    },
  },
});
new deploy.BucketDeployment(site, 'Publish', {
  sources: [deploy.Source.asset(path.join(__dirname, '../site'))], destinationBucket: bucket,
  distribution, distributionPaths: ['/*'], cacheControl: [deploy.CacheControl.maxAge(cdk.Duration.minutes(5))],
});
if (customDomain) {
  for (const recordName of ['valid.company', 'www.valid.company']) {
    const target = route53.RecordTarget.fromAlias(new targets.CloudFrontTarget(distribution));
    new route53.ARecord(site, recordName + 'A', { zone, recordName, target });
    new route53.AaaaRecord(site, recordName + 'AAAA', { zone, recordName, target });
  }
}
new cdk.CfnOutput(site, 'PreviewUrl', { value: `https://${distribution.distributionDomainName}` });
new cdk.CfnOutput(site, 'WebsiteUrl', { value: customDomain ? 'https://valid.company' : `https://${distribution.distributionDomainName}` });
new cdk.CfnOutput(site, 'DistributionId', { value: distribution.distributionId });
