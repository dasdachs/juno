import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findPreviewResult, verifyPublicPreview } from './preview-result.mjs';

const sha = 'a1'.repeat(20);
const query = { sha, project: 'juno-preview', alias: 'preview-calendar-ux' };
const exact = 'https://a1b2c3d4.juno-preview.pages.dev/';
const check = {
  app: { slug: 'cloudflare-pages' }, head_sha: sha, status: 'completed', conclusion: 'success',
  html_url: 'https://github.com/example/preview/runs/5', details_url: 'https://dash.cloudflare.com/',
  output: { summary: `Preview: [open](${exact})` },
};

test('reports only a successful Cloudflare Pages deployment for the exact requested commit', () => {
  for (const change of [{ conclusion: 'failure' }, { status: 'in_progress' }, { head_sha: 'a2'.repeat(20) }, { app: { slug: 'other' } }]) {
    assert.equal(findPreviewResult([{ ...check, ...change }], query), null);
  }
  assert.deepEqual(findPreviewResult([check], query), { url: exact, kind: 'exact', checkUrl: check.html_url });
});

test('never mistakes another project, mutable alias or unsafe URL for an exact deployment', () => {
  for (const url of ['https://a1b2c3d4.juno-preview.pages.dev.evil.invalid/', 'https://preview-calendar-ux.juno-preview.pages.dev/', 'https://a1b2c3d4.other.pages.dev/']) {
    const updated = { ...check, output: { summary: url } };
    assert.deepEqual(findPreviewResult([updated], query), {
      url: 'https://preview-calendar-ux.juno-preview.pages.dev/', kind: 'moving', checkUrl: check.html_url,
    });
  }
});

test('accepts only a successful unsigned HTTP response and does not follow sign-in redirects', async () => {
  await assert.rejects(verifyPublicPreview(exact, async (_url, options) => {
    assert.equal(options.redirect, 'error');
    assert.equal(options.headers, undefined);
    return new Response(null, { status: 302 });
  }), /302/);
  await verifyPublicPreview(exact, async () => new Response(null, { status: 200 }));
});
