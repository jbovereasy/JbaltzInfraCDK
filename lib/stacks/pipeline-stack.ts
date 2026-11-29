import { CfnOutput, Stack, StackProps } from 'aws-cdk-lib';
import { IDistribution } from 'aws-cdk-lib/aws-cloudfront';
import { OidcProviderNative } from 'aws-cdk-lib/aws-iam';
import { IBucket } from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';
import { GITHUB_OIDC } from '../config/github';
import { GitHubSiteDeployRole } from '../constructs/github-deploy-role';

export interface PipelineStackProps extends StackProps {
  readonly bucket: IBucket;
  readonly distribution: IDistribution;
}

export class PipelineStack extends Stack {
  public readonly siteDeployRole: GitHubSiteDeployRole;

  constructor(scope: Construct, id: string, props: PipelineStackProps) {
    super(scope, id, props);

    const provider = new OidcProviderNative(this, 'GitHubOidc', {
      url: `https://${GITHUB_OIDC.issuer}`,
      clientIds: [GITHUB_OIDC.audience],
      thumbprints: GITHUB_OIDC.thumbprints,
    });

    this.siteDeployRole = new GitHubSiteDeployRole(this, 'SiteDeploy', {
      bucket: props.bucket,
      distribution: props.distribution,
      provider,
      issuer: GITHUB_OIDC.issuer,
      audience: GITHUB_OIDC.audience,
      repo: GITHUB_OIDC.repo,
      subjectPrefix: GITHUB_OIDC.subjectPrefix,
      branch: GITHUB_OIDC.branch,
    });

    new CfnOutput(this, 'SiteDeployRoleArn', { value: this.siteDeployRole.role.roleArn });
    new CfnOutput(this, 'SiteBucketName', { value: props.bucket.bucketName });
    new CfnOutput(this, 'DistributionId', { value: props.distribution.distributionId });
  }
}
