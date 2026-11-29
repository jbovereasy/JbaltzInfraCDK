import { GitHubOidcConfig } from '../types';

export const GITHUB_OIDC: GitHubOidcConfig = {
  issuer: 'token.actions.githubusercontent.com',
  audience: 'sts.amazonaws.com',
  // Required by AWS::IAM::OIDCProvider (40 hex chars). AWS trusts GitHub's issuer through its own CA
  // library and does not check this value, but the field must be valid.
  thumbprints: ['6938fd4d98bab03faadb97b34396831e3780aea1'],
  repo: 'jbovereasy/JbaltzInfraCDK',
  // Check: GET https://api.github.com/repos/jbovereasy/JbaltzInfraCDK/actions/oidc/customization/sub
  subjectPrefix: 'repo:jbovereasy@24285539/JbaltzInfraCDK@1465984572',
  branch: 'main',
};
