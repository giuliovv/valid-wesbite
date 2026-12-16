# Valid Company

Minimal public website for Valid Robots: a dark cinematic Three.js workshop, an articulated arm assembling a three-part mechanism, and a short introduction behind The idea. No backend, analytics or cookies. The scene is an original procedural concept illustration, not a validated controller or advertised product capability. Google Fonts supplies Space Grotesk and DM Mono.

Preview: https://d82ugxagwe1g8.cloudfront.net · Distribution: `E1WU30BWGFYLM6` · Hosted zone: `Z0903510152LPDD0XAWPP`.

## Preview locally

```sh
npm ci
npm run build
python3 -m http.server 5191 --directory site
```

The yaw/shoulder/elbow/wrist rig uses inverse kinematics to pick up three machined parts and fit them onto a spindle. The second half of the loop physically disassembles the mechanism, avoiding a reset jump. Metal surfaces, environment reflections, contact shadows, subtle haze and pointer camera movement provide the lighting treatment. Three.js and RoomEnvironment are bundled and self-hosted by esbuild; no runtime CDN is needed. Rendering is capped at 30 fps with capped device pixel ratio. Background tabs pause rendering; reduced-motion starts paused and a static SVG remains available without WebGL. The pause/play button and native information dialog work with keyboard and touch.

## AWS deployment

Everything is owned by CDK/CloudFormation in account 854656252703, us-east-1:

- `ValidCompanyDns`: Route 53 public hosted zone for `valid.company`.
- `ValidCompanySite`: private S3 bucket, CloudFront with Origin Access Control and HTTPS redirect, response headers, and deployment/invalidation resources.

```sh
npm ci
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

`npm run check`, `npm run build`, and `npm run synth` inside `infra`. Browser checks cover desktop/mobile overflow, WebGL scene initialization, pause/play, keyboard dialog navigation, reduced-motion initialization and the WebGL-unavailable fallback.
