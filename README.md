# JbaltzInfraCDK

Infrastructure for [jbaltz.com](https://jbaltz.com), written in AWS CDK
(TypeScript). All three stacks are deployed in production in `us-east-1`.

![Architecture](docs/architecture.png)

| Stack | What it runs |
| --- | --- |
| `JbaltzStaticStack` | Private S3 bucket behind CloudFront (Origin Access Control), ACM certificate, and a CloudFront Function that 301s `www.jbaltz.com` to `jbaltz.com` |
| `JBRedirectStack` | 301 redirect from `johnbaltazar.com` and `www.johnbaltazar.com` to `jbaltz.com` (own certificate, distribution, function, and Route 53 alias records) |
| `JbaltzPipelineStack` | AWS access for GitHub Actions: the GitHub OIDC identity provider and a least-privilege role that can only upload to the site bucket and invalidate the distribution |

DNS for jbaltz.com is in Cloudflare (DNS only, not proxied) and is managed by
hand. DNS for johnbaltazar.com is a Route 53 hosted zone; CDK manages its alias
records.

## Setup

```sh
cp .env.example .env   # then set AWS_ACCOUNT_ID to your 12-digit account ID
npm ci
npx cdk diff           # diffs all stacks; expect "There were no differences"
```

## Useful commands

* `npm run build`   type-check the project
* `npm run watch`   watch for changes and type-check
* `npm run test`    run the jest unit tests
* `npx cdk synth`   synthesize the CloudFormation templates
* `npx cdk diff`    compare all stacks with what is deployed
* `npx cdk deploy <stack>` (or `--all`)  deploy to the account in `.env`

## Deploying site content

Content in `site/` is not deployed by CDK. Pushing a change under `site/` to
`main` runs [`.github/workflows/deploy-site.yml`](.github/workflows/deploy-site.yml),
which:

1. checks that the repository secret and variables below are set;
2. signs in to AWS through GitHub OIDC (no stored AWS keys) by assuming the
   site-deploy role, which trusts only the `main` branch of this repository;
3. runs `aws s3 sync site/ s3://<bucket>/ --delete`;
4. invalidates the CloudFront cache.

You can also start it by hand under **Actions → Deploy site → Run workflow**.

It needs these settings under **Settings → Secrets and variables → Actions**.
Their values are the `JbaltzPipelineStack` outputs.

| Kind | Name | Value |
| --- | --- | --- |
| Secret | `AWS_ROLE_ARN` | `SiteDeployRoleArn` output (a secret because it contains the account ID) |
| Variable | `SITE_BUCKET` | `SiteBucketName` output |
| Variable | `DISTRIBUTION_ID` | `DistributionId` output |

Bucket versioning keeps overwritten or deleted files for 7 days, and the
deploy role cannot delete old versions, so a bad deploy can be rolled back.

### Manual fallback

With local AWS credentials:

```sh
aws s3 sync site/ s3://<bucket>/ --delete
aws cloudfront create-invalidation --distribution-id <id> --paths '/*'
```
