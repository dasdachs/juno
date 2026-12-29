import assert from 'node:assert/strict';
import { test } from 'node:test';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { extractStaticPreview, selectPreviewArtifact, validatePreviewProject, validateStaticEntry } from './forgejo-preview.mjs';

const sha = 'a1'.repeat(20);
const run = {
  id: 42, status: 'success', event: 'push', workflow_id: 'checks.yml', commit_sha: sha,
  repository: { full_name: 'owner/juno' }, is_fork_pull_request: false,
};
const artifact = { id: 19, run_id: 42, expired: false, name: `preview-${sha}`, size_in_bytes: 12345 };
const input = { runId: 42, repo: 'owner/juno', sha };

test('requires a successful push check and a unique artifact from that exact run and commit', () => {
  assert.equal(selectPreviewArtifact(run, [artifact], input), 19);
  for (const delta of [{ status: 'failure' }, { workflow_id: 'other.yml' }, { event: 'pull_request' }, { commit_sha: 'b2'.repeat(20) }, { is_fork_pull_request: true }]) {
    assert.throws(() => selectPreviewArtifact({ ...run, ...delta }, [artifact], input), /successful/);
  }
  for (const items of [[{ ...artifact, run_id: 43 }], [{ ...artifact, expired: true }], [artifact, artifact]]) {
    assert.throws(() => selectPreviewArtifact(run, items, input), /artifact/);
  }
});

test('refuses artifact paths that could escape the staging directory or run code on Pages', () => {
  const entry = (fileName, mode = 0o100644, uncompressedSize = 100) => ({ fileName, externalFileAttributes: mode * 65536, uncompressedSize });
  assert.equal(validateStaticEntry(entry('assets/index-ABC123.js')), 'assets/index-ABC123.js');
  for (const name of ['../secret', 'assets/../../secret', '/index.html', '_worker.js', '_worker.js/index.js', 'functions/foo.js', 'wrangler.toml', '.wrangler/cache', 'a\\b']) {
    assert.throws(() => validateStaticEntry(entry(name)), /unsafe|static/);
  }
  assert.throws(() => validateStaticEntry(entry('index.html', 0o120777)), /unsafe/);
  assert.throws(() => validateStaticEntry(entry('index.html', 0o100644, 26 * 1024 ** 2)), /size/);
});

test('requires a real index.html file in a ZIP asset', async (t) => {
  const cwd = mkdtempSync(join(tmpdir(), 'juno-static-test-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const zip = join(cwd, 'site.zip');
  // ZIP fixtures with one file and one directory, respectively.
  writeFileSync(zip, Buffer.from('UEsDBBQAAAAAAI6FfV3D2GhzDQAAAA0AAAAKAAAAaW5kZXguaHRtbDxoMT5KdW5vPC9oMT5QSwECFAMUAAAAAACOhX1dw9hocw0AAAANAAAACgAAAAAAAAAAAAAAgAEAAAAAaW5kZXguaHRtbFBLBQYAAAAAAQABADgAAAA1AAAAAAA=', 'base64'));
  await extractStaticPreview(zip, join(cwd, 'file'));
  assert.equal(readFileSync(join(cwd, 'file/index.html'), 'utf8'), '<h1>Juno</h1>');
  writeFileSync(zip, Buffer.from('UEsDBBQAAAAAAI6FfV0AAAAAAAAAAAAAAAALAAAAaW5kZXguaHRtbC9QSwECFAMUAAAAAACOhX1dAAAAAAAAAAAAAAAACwAAAAAAAAAAABAA/UEAAAAAaW5kZXguaHRtbC9QSwUGAAAAAAEAAQA5AAAAKQAAAAAA', 'base64'));
  await assert.rejects(extractStaticPreview(zip, join(cwd, 'directory')), /no index.html/);
});

test('fails before upload if Cloudflare treats the requested branch as production', () => {
  assert.doesNotThrow(() => validatePreviewProject({ name: 'juno-preview', production_branch: 'main' }, 'juno-preview'));
  for (const project of [{}, { name: 'juno-preview', production_branch: 'preview/calendar' }, { name: 'other', production_branch: 'main' }]) {
    assert.throws(() => validatePreviewProject(project, 'juno-preview'), /production branch/);
  }
});
