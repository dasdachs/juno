import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, createWriteStream, lstatSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { pipeline } from 'node:stream/promises';
import { Transform } from 'node:stream';
import yauzl from 'yauzl';
import { isFullSha } from './build-label.mjs';
import { verifyPublicPreview } from './preview-result.mjs';

const maxFile = 25 * 1024 ** 2;
const maxArchive = 64 * 1024 ** 2;
const id = (value) => Number.isSafeInteger(value) && value > 0;
const label = (value) => /^[a-z0-9]+(?:-[a-z0-9]+)*(?![\s\S])/.test(value ?? '') && value.length <= 55;

export function selectPreviewArtifact(run, artifacts, { repo, sha, runId }) {
  if (run.id !== runId || run.repository?.full_name !== repo || run.workflow_id !== 'checks.yml' || run.event !== 'push' ||
      run.status !== 'success' || run.is_fork_pull_request !== false || run.commit_sha !== sha || !isFullSha(sha)) {
    throw new Error('Expected a successful same-repository push check for the requested commit');
  }
  const matching = artifacts.filter((artifact) => artifact.name === `preview-${sha}` && artifact.run_id === runId &&
    artifact.expired === false && id(artifact.id) && artifact.size_in_bytes > 0 && artifact.size_in_bytes <= maxArchive);
  if (matching.length !== 1) throw new Error('Expected one unexpired preview artifact from that run');
  return matching[0].id;
}

export function validateStaticEntry(entry) {
  const name = entry.fileName;
  const mode = (entry.externalFileAttributes >>> 16) & 0o170000;
  const directory = name.endsWith('/');
  const segments = name.replace(/\/$/, '').split('/');
  if (segments.some((part) => !/^[A-Za-z0-9_-][A-Za-z0-9_.-]*(?![\s\S])/.test(part)) ||
      /^(?:_worker\.js|functions|wrangler(?:\..+)?)(?:\/|$)/i.test(name) ||
      mode && mode !== (directory ? 0o040000 : 0o100000)) {
    throw new Error(`Refusing unsafe or non-static archive path: ${name}`);
  }
  if (entry.uncompressedSize > maxFile || (directory && entry.uncompressedSize !== 0)) throw new Error('Archive entry exceeds permitted size');
  return name;
}

export async function extractStaticPreview(archive, destination) {
  const zip = await yauzl.openPromise(archive, { strictFileNames: true });
  let total = 0;
  let entries = 0;
  try {
    for await (const entry of zip.eachEntry()) {
      const name = validateStaticEntry(entry);
      if (++entries > 20_000 || (total += entry.uncompressedSize) > maxArchive) throw new Error('Archive exceeds permitted size');
      const path = join(destination, name);
      if (name.endsWith('/')) mkdirSync(path, { recursive: true });
      else {
        mkdirSync(dirname(path), { recursive: true });
        await pipeline(await zip.openReadStreamPromise(entry), createWriteStream(path, { flags: 'wx' }));
      }
    }
  } finally {
    zip.close();
  }
  if (!lstatSync(join(destination, 'index.html'), { throwIfNoEntry: false })?.isFile()) {
    throw new Error('Preview artifact has no index.html file');
  }
}

export function validatePreviewProject(project, expectedName) {
  if (project?.name !== expectedName || project.production_branch !== 'main') {
    throw new Error('The preview Pages project must have main as its production branch');
  }
}

async function publish({ env = process.env } = {}) {
  const repo = env.JUNO_SOURCE_REPO;
  const sha = env.JUNO_SOURCE_SHA;
  const runId = Number(env.JUNO_SOURCE_RUN);
  const project = env.JUNO_PREVIEW_PROJECT;
  const feature = env.JUNO_PREVIEW_FEATURE;
  if (env.JUNO_FORGEJO_PREVIEWS_ENABLED !== 'true' || env.JUNO_REF !== 'refs/heads/main' || env.JUNO_EVENT !== 'workflow_dispatch' ||
      !/^[A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+$/.test(repo ?? '') || repo.endsWith('/.') || repo.endsWith('/..') || !id(runId) ||
      !isFullSha(sha) || !label(project) || project === 'juno' || !label(feature) ||
      !env.JUNO_SOURCE_READ_TOKEN || !env.CLOUDFLARE_API_TOKEN || !/^[a-f0-9]{32}$/.test(env.CLOUDFLARE_ACCOUNT_ID ?? '')) {
    throw new Error('Preview publication is disabled or configuration is incomplete');
  }
  const api = async (path) => {
    const response = await fetch(`https://codeberg.org/api/v1/repos/${repo}/actions/${path}`, {
      headers: { Authorization: `token ${env.JUNO_SOURCE_READ_TOKEN}` }, redirect: 'error', signal: AbortSignal.timeout(60_000),
    });
    if (!response.ok) throw new Error(`Forgejo ${path} returned HTTP ${response.status}`);
    return response;
  };
  const run = await (await api(`runs/${runId}`)).json();
  const { artifacts } = await (await api(`runs/${runId}/artifacts`)).json();
  const artifact = selectPreviewArtifact(run, artifacts, { repo, sha, runId });
  const projectInfo = await fetch(`https://api.cloudflare.com/client/v4/accounts/${env.CLOUDFLARE_ACCOUNT_ID}/pages/projects/${project}`, {
    headers: { Authorization: `Bearer ${env.CLOUDFLARE_API_TOKEN}` }, redirect: 'error', signal: AbortSignal.timeout(15_000),
  });
  if (!projectInfo.ok) throw new Error(`Cannot verify the preview Pages project (HTTP ${projectInfo.status})`);
  validatePreviewProject((await projectInfo.json()).result, project);
  const staging = mkdtempSync(join(tmpdir(), 'juno-forgejo-preview-'));
  try {
    const archive = join(staging, 'preview.zip');
    const download = await api(`artifacts/${artifact}/zip`);
    let received = 0;
    const limiter = new Transform({ transform(chunk, _encoding, callback) {
      received += chunk.length;
      callback(received > maxArchive ? new Error('Download exceeds permitted size') : null, chunk);
    } });
    await pipeline(download.body, limiter, createWriteStream(archive));
    const site = join(staging, 'site');
    await extractStaticPreview(archive, site);
    const stdout = execFileSync('npm', ['exec', '--no', '--', 'wrangler', 'pages', 'deploy', site,
      '--project-name', project, '--branch', `preview/${feature}`, '--commit-hash', sha], {
      encoding: 'utf8', env: { ...env, NO_COLOR: '1', JUNO_SOURCE_READ_TOKEN: '' },
    });
    const url = stdout.match(new RegExp(`https://[a-f0-9]{8,}\\.${project}\\.pages\\.dev(?=\\s|/|$)`))?.[0];
    if (!url) throw new Error('Wrangler did not report a verifiable hash-based preview URL');
    await verifyPublicPreview(url);
    console.log(`Public preview: ${url}\nCommit: ${sha}`);
  } finally {
    rmSync(staging, { force: true, recursive: true });
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await publish();
