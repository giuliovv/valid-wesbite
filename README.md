# Valid Company

Minimal public website for Valid Robots. Static HTML, CSS and an original interactive SVG illustration. No framework, backend, analytics or cookies. The arm is illustrative, not a simulation or advertised product capability. Google Fonts supplies Space Grotesk and DM Mono.

Preview: https://d82ugxagwe1g8.cloudfront.net · Distribution: `E1WU30BWGFYLM6` · Hosted zone: `Z0903510152LPDD0XAWPP`.

## Preview locally

```sh
python3 -m http.server 5191 --directory site
```

Pointer movement or the Move the arm button animates a two-link kinematic illustration. Keyboard and touch use the same button. Reduced-motion visitors get static poses instead. Motion pauses in background tabs.

## AWS deployment

Everything is owned by CDK/CloudFormation in account 854656252703, us-east-1:

- `ValidCompanyDns`: Route 53 public hosted zone for `valid.company`.
- `ValidCompanySite`: private S3 bucket, CloudFront with Origin Access Control and HTTPS redirect, response headers, and deployment/invalidation resources.

```sh
cd infra
npm ci
npm run deploy
```

The first deploy publishes a working CloudFront preview without waiting for domain ownership. Get nameservers and preview URL from the stack outputs.

In Squarespace, set the domain's **custom nameservers** to the four Route 53 values. This changes DNS hosting only, not the registrar. Preserve any existing email/verification/DNSSEC configuration before switching. Then activate the custom domain:

```sh
npm run deploy:domain
```

That adds an ACM certificate with DNS validation, CloudFront aliases, and apex/www Route 53 A/AAAA aliases. The activation command persists the setting in `infra/cdk.json`; subsequent ordinary deploys retain the domain and certificate. Commit that context change after activation. ACM validation requires the public delegation to be working first.

Hosting has no always-on server. Route 53 adds a small fixed hosted-zone charge; S3/CloudFront usage is metered. No NAT gateway, database or application Lambda is created. CDK's deployment helper Lambdas run only for provisioning/deployment.

To remove the site, destroy `ValidCompanySite` first; retain the DNS zone if other services depend on it. The bucket has auto-delete configured for intentional stack destruction. `ValidCompanyDns` is separate so a website rebuild does not require changing nameservers.

## Checks

`node --check site/app.js`, `npm run synth` inside `infra`, plus Playwright checks at 1440, 390 and 320px: no horizontal overflow, no JavaScript errors, motion and pause controls work, and reduced-motion clicks produce static poses.
