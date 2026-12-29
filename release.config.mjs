import { fileURLToPath } from 'node:url';

export const analyzerOptions = { preset: 'conventionalcommits' };

/** While true, main publishes X.Y.Z-beta.N. Set it to false to go stable (X.Y.Z). */
export const betaFromMain = true;

export function releaseConfig({ forge = 'git', beta = betaFromMain, prepareCmd = 'node scripts/ci/release-build.mjs ${nextRelease.version}' } = {}) {
  return {
    // semantic-release insists on one existing stable branch. During the beta that
    // is develop, which never publishes: the workflow only runs on main.
    branches: beta ? ['develop', { name: 'main', prerelease: 'beta' }] : ['main'],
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
