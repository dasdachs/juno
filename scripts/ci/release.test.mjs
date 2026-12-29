import assert from 'node:assert/strict';
import { existsSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { Writable } from 'node:stream';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { git } from './git.mjs';
import { canPublish, deployBranch, planRelease, rebuildTaggedRelease, validateRetry } from './release.mjs';
import { releaseConfig } from '../../release.config.mjs';
import semanticRelease from 'semantic-release';

// Keeps semantic-release's log out of the test report
const silent = () => new Writable({ write: (_chunk, _encoding, done) => done() });

// On a CI machine these would name the real branch instead of the fixture's
const localEnv = () => Object.fromEntries(
  Object.entries(process.env).filter(([key]) => key !== 'CI' && !key.startsWith('GITHUB_')));

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'juno-release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const cwd = join(dir, 'checkout');
  const remote = join(dir, 'remote.git');
  git(dir, 'init', '--bare', '-qb', 'main', remote);
  git(dir, 'init', '-qb', 'main', cwd);
  git(cwd, 'config', 'user.name', 'Test'); git(cwd, 'config', 'user.email', 'test@example.invalid');
  git(cwd, 'config', 'commit.gpgsign', 'false'); git(cwd, 'config', 'tag.gpgsign', 'false');
  git(cwd, 'remote', 'add', 'origin', remote);
  writeFileSync(join(cwd, 'package.json'), '{"version":"0.0.0"}');
  writeFileSync(join(cwd, 'package-lock.json'), '{"version":"0.0.0","lockfileVersion":3,"packages":{"":{"version":"0.0.0"}}}');
  git(cwd, 'add', '.');
  const commit = (message) => {
    git(cwd, 'commit', '--allow-empty', '-qm', message); git(cwd, 'push', '-q', 'origin', 'main');
    return git(cwd, 'rev-parse', 'HEAD');
  };
  const base = commit('feat: legacy release-looking message');
  const tags = () => git(remote, 'tag', '--sort=v:refname');
  return { cwd, remote, base, commit, tags };
}

test('only an explicitly enabled release branch can publish', () => {
  assert.equal(canPublish({ JUNO_RELEASES_ENABLED: 'true' }, 'refs/heads/main', 'push'), true);
  assert.equal(canPublish({ JUNO_RELEASES_ENABLED: 'true' }, 'refs/heads/develop', 'push'), true);
  assert.equal(canPublish({}, 'refs/heads/main', 'push'), false);
  assert.equal(canPublish({ JUNO_RELEASES_ENABLED: 'true' }, 'refs/heads/feature/work', 'push'), false);
  assert.equal(canPublish({ JUNO_RELEASES_ENABLED: 'true' }, 'refs/heads/main', 'pull_request'), false);
});

test('publishes real tags to a disposable repo, rejects a failed build, and retries without retagging', async (t) => {
  const { cwd, remote, base, commit, tags } = fixture(t);
  let head = commit('docs: describe activation');
  assert.equal(await planRelease({ cwd, base, head }), null);
  head = commit('feat: launch');
  assert.ok(await planRelease({ cwd, base, head }));
  const run = (command) => semanticRelease({ ...releaseConfig({ prepareCmd: command ?? 'true' }), repositoryUrl: pathToFileURL(remote).href, ci: false }, { cwd, env: localEnv(), stdout: silent(), stderr: silent() });
  await assert.rejects(run('false'), (error) => error.pluginName === '@semantic-release/exec' || /Command failed.*false/.test(error.message));
  assert.equal(tags(), '');
  assert.equal((await run()).nextRelease.gitTag, 'v1.0.0');
  assert.equal(validateRetry({ cwd, tag: 'v1.0.0', sha: head, tip: head }), '1.0.0');
  assert.throws(() => validateRetry({ cwd, tag: 'v1.0.0', sha: base, tip: head }), /tag and commit/);
  assert.equal(tags(), 'v1.0.0');
  const docs = commit('docs: describe the release');
  const firstRelease = head;
  await assert.rejects(planRelease({ cwd, base: docs, head: docs }), /release tag predates activation/);
  mkdirSync(join(cwd, 'node_modules'));
  writeFileSync(join(cwd, 'node_modules/stale-dependency'), 'dispatch checkout');
  await rebuildTaggedRelease({ cwd, sha: firstRelease, version: '1.0.0', build: (version, directory) => {
    assert.equal(version, '1.0.0');
    assert.equal(git(directory, 'rev-parse', 'HEAD'), firstRelease);
    assert.equal(existsSync(join(directory, 'node_modules/stale-dependency')), false);
  } });
  assert.equal(tags(), 'v1.0.0');
  git(cwd, 'switch', 'main');
  for (const [message, version] of [['fix: repair', 'v1.0.1'], ['feat: extend', 'v1.1.0'], ['feat!: replace', 'v2.0.0']]) {
    head = commit(message);
    assert.ok(await planRelease({ cwd, base, head }));
    assert.equal((await run()).nextRelease.gitTag, version);
  }
  assert.throws(() => validateRetry({ cwd, tag: 'v1.0.0', sha: git(cwd, 'rev-list', '-n1', 'v1.0.0'), tip: head }), /latest/);
  assert.equal(await planRelease({ cwd, base, head: commit('docs: update notes') }), null);
  assert.equal(await run(), false);
});

test('develop publishes numbered betas on the live site until main ships the stable version', async (t) => {
  const { cwd, remote, base } = fixture(t);
  const commitOn = (branch, message) => {
    git(cwd, 'switch', '-q', branch);
    git(cwd, 'commit', '--allow-empty', '-qm', message); git(cwd, 'push', '-q', 'origin', branch);
    return git(cwd, 'rev-parse', 'HEAD');
  };
  const run = () => semanticRelease({ ...releaseConfig({ prepareCmd: 'true' }), repositoryUrl: pathToFileURL(remote).href, ci: false }, { cwd, env: localEnv(), stdout: silent(), stderr: silent() });
  const branch = 'develop';
  git(cwd, 'branch', 'develop');

  let head;
  for (const [message, version] of [['feat: launch', '1.0.0-beta.1'], ['fix: repair', '1.0.0-beta.2']]) {
    head = commitOn('develop', message);
    assert.ok(await planRelease({ cwd, base, head, branch }));
    assert.equal((await run()).nextRelease.version, version);
  }
  assert.equal(validateRetry({ cwd, tag: 'v1.0.0-beta.2', sha: head, tip: head, branch }), '1.0.0-beta.2');
  assert.throws(() => validateRetry({ cwd, tag: 'v1.0.0-beta.1', sha: head, tip: head, branch }), /latest/);
  assert.equal(await planRelease({ cwd, base, head: commitOn('develop', 'docs: explain'), branch }), null);
  assert.equal(deployBranch(cwd, 'develop'), 'main');

  // Promotion is a fast-forward of main to develop
  git(cwd, 'switch', '-q', 'main'); git(cwd, 'merge', '-q', '--ff-only', 'develop'); git(cwd, 'push', '-q', 'origin', 'main');
  head = git(cwd, 'rev-parse', 'HEAD');
  assert.ok(await planRelease({ cwd, base, head, branch: 'main' }));
  assert.equal((await run()).nextRelease.version, '1.0.0');
  assert.equal(deployBranch(cwd, 'main'), 'main');
  assert.equal(deployBranch(cwd, 'develop'), 'develop');

  head = commitOn('develop', 'feat: extend');
  assert.ok(await planRelease({ cwd, base, head, branch }));
  assert.equal((await run()).nextRelease.version, '1.1.0-beta.1');
});
