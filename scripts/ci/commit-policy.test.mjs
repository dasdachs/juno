import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { checkRange, checkManifest, checkTitle } from './commit-policy.mjs';
import { analyzeCommits } from '@semantic-release/commit-analyzer';
import { analyzerOptions } from '../../release.config.mjs';

const cases = [
  ['fix: correct it', 'patch'], ['perf: speed it up', 'patch'],
  ['feat: add it', 'minor'], ['feat!: change it', 'major'],
  ['refactor: revise it\n\nBREAKING CHANGE: incompatible now', 'major'],
  ['docs: describe it', null], ['chore: maintain it', null], ['test: exercise it', null],
];

test('Conventional Commits policy agrees with the release analyzer', async () => {
  for (const [message, expected] of cases) {
    await checkTitle(message);
    assert.equal(await analyzeCommits(analyzerOptions, { cwd: process.cwd(), commits: [{ message }], logger: { log() {} } }), expected);
  }
  await checkTitle('fix: treat $(printf x) and `echo y` as text');
  await assert.rejects(checkTitle('not a conventional title'), /type-empty/);
  await assert.rejects(checkTitle('fix:    '), /header-trim|subject-empty/);
});

test('rejects a bad earlier commit and a manually bumped version even if reverted', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'juno-commit-policy-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const git = (...args) => execFileSync('git', args, { cwd, encoding: 'utf8' }).trim();
  const commit = (message) => {
    git('add', '.'); git('-c', 'user.name=Test', '-c', 'user.email=test@example.invalid', 'commit', '--allow-empty', '-qm', message);
    return git('rev-parse', 'HEAD');
  };
  const versions = (version, lock = version) => {
    writeFileSync(join(cwd, 'package.json'), JSON.stringify({ version }));
    writeFileSync(join(cwd, 'package-lock.json'), JSON.stringify({ version: lock, packages: { '': { version: lock } } }));
  };
  git('init', '-qb', 'main');
  git('config', 'commit.gpgsign', 'false');
  versions('0.0.0');
  const base = commit('legacy history');
  const invalid = commit('invalid title');
  const valid = commit('fix: fix title');
  await assert.rejects(checkRange(base, valid, cwd), /invalid title/);
  await checkRange(invalid, valid, cwd);
  versions('0.0.0', '1.2.3');
  const bump = commit('chore: bump lock version');
  assert.throws(() => checkManifest(valid, bump, cwd), /package-lock/);
  versions('0.0.0');
  const reverted = commit('revert: restore lock version');
  assert.doesNotThrow(() => checkManifest(valid, reverted, cwd));
  await assert.rejects(checkRange(valid, reverted, cwd), /package-lock/);
});
