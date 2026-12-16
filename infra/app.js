const path = require('node:path');
const cdk = require('aws-cdk-lib');
const s3 = require('aws-cdk-lib/aws-s3');
const cloudfront = require('aws-cdk-lib/aws-cloudfront');
const origins = require('aws-cdk-lib/aws-cloudfront-origins');
const deploy = require('aws-cdk-lib/aws-s3-deployment');
const route53 = require('aws-cdk-lib/aws-route53');
const targets = require('aws-cdk-lib/aws-route53-targets');
const acm = require('aws-cdk-lib/aws-certificatemanager');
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
const distribution = new cloudfront.Distribution(site, 'Distribution', {
  ...(certificate ? { certificate, domainNames: ['valid.company', 'www.valid.company'] } : {}),
  defaultRootObject: 'index.html', priceClass: cloudfront.PriceClass.PRICE_CLASS_100,
  defaultBehavior: {
    origin: origins.S3BucketOrigin.withOriginAccessControl(bucket),
    viewerProtocolPolicy: cloudfront.ViewerProtocolPolicy.REDIRECT_TO_HTTPS,
    responseHeadersPolicy: headers, compress: true,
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
