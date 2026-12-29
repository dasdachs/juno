import assert from 'node:assert/strict';
import { test } from 'node:test';
import { resolveBuildLabel } from './build-label.mjs';

const sha = 'a1b2c3d' + '0'.repeat(33);

test('distinguishes release, preview, Pages preview and local development', () => {
  assert.equal(resolveBuildLabel({}), 'Development build');
  assert.equal(resolveBuildLabel({ JUNO_BUILD_KIND: 'release', JUNO_VERSION: '1.2.3' }), 'Version 1.2.3');
  assert.equal(resolveBuildLabel({ JUNO_BUILD_KIND: 'release', JUNO_VERSION: '1.0.0-beta.12' }), 'Version 1.0.0-beta.12');
  assert.equal(resolveBuildLabel({ JUNO_BUILD_KIND: 'preview', JUNO_BUILD_SHA: sha }), 'Preview · a1b2c3d');
  assert.equal(resolveBuildLabel({ CF_PAGES_BRANCH: 'preview/calendar-ux', CF_PAGES_COMMIT_SHA: sha }), 'Preview · a1b2c3d');
});

test('fails the build for invalid release or preview metadata', () => {
  for (const version of [undefined, 'v1.2.3', '01.2.3', '1.2.3-beta', '1.2.3-beta.0', '1.2.3-beta.01', '1.2.3-alpha.1', '1.2.3-beta.1\n', '1.2.3\n']) {
    assert.throws(() => resolveBuildLabel({ JUNO_BUILD_KIND: 'release', JUNO_VERSION: version }), /JUNO_VERSION/);
  }
  for (const value of [undefined, 'a1b2c3d', `${sha}\n`]) {
    assert.throws(() => resolveBuildLabel({ JUNO_BUILD_KIND: 'preview', JUNO_BUILD_SHA: value }), /JUNO_BUILD_SHA/);
  }
  assert.throws(() => resolveBuildLabel({ CF_PAGES_BRANCH: 'preview/calendar-ux' }), /CF_PAGES_COMMIT_SHA/);
  assert.throws(() => resolveBuildLabel({ JUNO_BUILD_KIND: 'production' }), /JUNO_BUILD_KIND/);
});
