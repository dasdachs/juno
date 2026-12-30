import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { git } from './git.mjs';
import { resolveReleaseNotes } from './release-notes.mjs';

test('a release lists its own user-facing commits, also when its tag is redeployed', (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'juno-notes-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  git(cwd, 'init', '-qb', 'main');
  git(cwd, 'config', 'user.name', 'Test'); git(cwd, 'config', 'user.email', 'test@example.invalid');
  git(cwd, 'config', 'commit.gpgsign', 'false'); git(cwd, 'config', 'tag.gpgsign', 'false');
  const commit = (message) => git(cwd, 'commit', '--allow-empty', '-qm', message);
  const notes = (version) => resolveReleaseNotes({ JUNO_BUILD_KIND: 'release', JUNO_VERSION: version }, cwd);

  commit('feat: launch');
  assert.deepEqual(notes('1.0.0-beta.9'), []);
  git(cwd, 'tag', 'v1.0.0-beta.9');
  for (const message of ['fix(calendar): wrap long notes (#12)', 'docs: explain', 'feat!: add feedback links']) commit(message);
  const expected = ['Add feedback links', 'Wrap long notes'];
  assert.deepEqual(notes('1.0.0-beta.10'), expected);
  git(cwd, 'tag', 'v1.0.0-beta.10');
  assert.deepEqual(notes('1.0.0-beta.10'), expected);
  commit('perf: load faster');
  assert.deepEqual(notes('1.0.0'), ['Load faster']);
  assert.deepEqual(resolveReleaseNotes({}, cwd), []);
});
