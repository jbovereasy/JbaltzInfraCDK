import { Duration } from 'aws-cdk-lib';
import { IDistribution } from 'aws-cdk-lib/aws-cloudfront';
import { IOidcProvider, OpenIdConnectPrincipal, PolicyStatement, Role } from 'aws-cdk-lib/aws-iam';
import { IBucket } from 'aws-cdk-lib/aws-s3';
import { Construct } from 'constructs';

export interface GitHubSiteDeployRoleProps {
  readonly bucket: IBucket;
  readonly distribution: IDistribution;
  readonly provider: IOidcProvider;
  readonly issuer: string;
  readonly audience: string;
  readonly repo: string;
  readonly subjectPrefix: string;
  readonly branch?: string;
}

export class GitHubSiteDeployRole extends Construct {
  public readonly role: Role;

  constructor(scope: Construct, id: string, props: GitHubSiteDeployRoleProps) {
    super(scope, id);

    const branch = props.branch ?? 'main';

    const conditions = {
      StringEquals: {
        [`${props.issuer}:aud`]: props.audience,
        [`${props.issuer}:sub`]: `${props.subjectPrefix}:ref:refs/heads/${branch}`,
      },
    };

    this.role = new Role(this, 'Role', {
      assumedBy: new OpenIdConnectPrincipal(props.provider, conditions),
      maxSessionDuration: Duration.hours(1),
      description: `IAM role assumed by GitHub Actions for ${props.repo} (${branch})`,
    });

    this.role.addToPolicy(new PolicyStatement({
      actions: ['s3:ListBucket'],
      resources: [props.bucket.bucketArn],
    }));
    props.bucket.grantPut(this.role);
    this.role.addToPolicy(new PolicyStatement({
      actions: ['s3:DeleteObject'],
      resources: [props.bucket.arnForObjects('*')],
    }));

    props.distribution.grantCreateInvalidation(this.role);
  }
}
