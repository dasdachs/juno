import { fileURLToPath } from 'node:url';

export const analyzerOptions = { preset: 'conventionalcommits' };

export function releaseConfig({ forge = 'git', prepareCmd = 'node scripts/ci/release-build.mjs ${nextRelease.version}' } = {}) {
  return {
    // develop publishes X.Y.Z-beta.N; main publishes X.Y.Z
    branches: ['main', { name: 'develop', prerelease: 'beta' }],
    tagFormat: 'v${version}',
    plugins: [
      ['@semantic-release/commit-analyzer', analyzerOptions],
      ['@semantic-release/release-notes-generator', analyzerOptions],
      [fileURLToPath(import.meta.resolve('@semantic-release/exec')), { prepareCmd }],
      ...(forge === 'github' ? [['@semantic-release/github', {
        successComment: false, failComment: false, failTitle: false, releasedLabels: false,
      }]] : []),
    ],
  };
}

export default releaseConfig();
