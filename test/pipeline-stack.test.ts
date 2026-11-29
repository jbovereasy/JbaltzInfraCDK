import { App } from 'aws-cdk-lib';
import { Match, Template } from 'aws-cdk-lib/assertions';
import { PipelineStack } from '../lib/stacks/pipeline-stack';
import { StaticStack } from '../lib/stacks/static-stack';

describe('PipelineStack', () => {
  const app = new App();
  const env = { account: '123456789012', region: 'us-east-1' };
  const site = new StaticStack(app, 'TestStaticStack', { env });
  const pipeline = new PipelineStack(app, 'TestPipelineStack', {
    env,
    bucket: site.bucket,
    distribution: site.distribution,
  });
  const template = Template.fromStack(pipeline);

  test('only main of this repo can assume the site deploy role', () => {
    template.hasResourceProperties('AWS::IAM::Role', {
      AssumeRolePolicyDocument: {
        Statement: [
          Match.objectLike({
            Action: 'sts:AssumeRoleWithWebIdentity',
            Condition: {
              StringEquals: {
                'token.actions.githubusercontent.com:aud': 'sts.amazonaws.com',
                'token.actions.githubusercontent.com:sub': 'repo:jbovereasy@24285539/JbaltzInfraCDK@1465984572:ref:refs/heads/main',
              },
            },
          }),
        ],
      },
    });
  });

  test('role cannot erase object versions or act on every resource', () => {
    const policies = JSON.stringify(template.findResources('AWS::IAM::Policy'));
    expect(policies).not.toContain('s3:DeleteObjectVersion');
    expect(policies).not.toContain('s3:DeleteObject*');
    expect(policies).not.toMatch(/"Resource":"\*"/);
  });

  test('deploys after the static stack it reads from', () => {
    expect(pipeline.dependencies).toContain(site);
  });
});
