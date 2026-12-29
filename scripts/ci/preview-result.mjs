import { pathToFileURL } from 'node:url';
import { isFullSha } from './build-label.mjs';

const label = (value) => typeof value === 'string' && /^[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?![\s\S])/.test(value);

export function findPreviewResult(checks, { sha, project, alias }) {
  if (!isFullSha(sha) || !label(project) || !label(alias)) throw new Error('Expected commit SHA, Pages project and branch alias');
  const check = checks.find((item) => item.head_sha === sha && item.app?.slug === 'cloudflare-pages');
  if (check?.status !== 'completed' || check.conclusion !== 'success') return null;
  const host = `${project}.pages.dev`;
  const values = [check.details_url, check.output?.summary, check.output?.text];
  for (const candidate of values.flatMap((value) => String(value ?? '').match(/https:\/\/[^\s)<>"'\]]+/g) ?? [])) {
    const url = URL.parse(candidate);
    if (!url || url.username || url.password || url.port || !url.hostname.endsWith(`.${host}`)) continue;
    const subdomain = url.hostname.slice(0, -(host.length + 1));
    if (subdomain !== alias && /^[a-f0-9]{8,}$/.test(subdomain)) {
      return { url: url.origin + '/', kind: 'exact', checkUrl: check.html_url };
    }
  }
  return { url: `https://${alias}.${host}/`, kind: 'moving', checkUrl: check.html_url };
}

export async function verifyPublicPreview(url, fetcher = fetch) {
  const response = await fetcher(url, { redirect: 'error', signal: AbortSignal.timeout(15_000) });
  await response.body?.cancel();
  if (!response.ok) throw new Error(`Public preview returned HTTP ${response.status}`);
}

async function readChecks(repo, sha) {
  const token = process.env.GH_TOKEN;
  const response = await fetch(`https://api.github.com/repos/${repo}/commits/${sha}/check-runs?per_page=100`, {
    headers: { Accept: 'application/vnd.github+json', ...(token && { Authorization: `Bearer ${token}` }) },
    redirect: 'error', signal: AbortSignal.timeout(15_000),
  });
  if (!response.ok) throw new Error(`GitHub checks API returned HTTP ${response.status}`);
  return (await response.json()).check_runs;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const [repo, sha, project, alias] = process.argv.slice(2);
    if (!/^[\w.-]+\/[\w.-]+$/.test(repo ?? '') || repo.split('/').some((part) => part === '.' || part === '..') || !isFullSha(sha)) {
      throw new Error('Usage: npm run preview:result -- OWNER/REPO COMMIT_SHA PAGES_PROJECT BRANCH_ALIAS');
    }
    const result = findPreviewResult(await readChecks(repo, sha), { sha, project, alias });
    if (!result) throw new Error('No successful Cloudflare Pages check for that commit yet');
    await verifyPublicPreview(result.url);
    console.log(JSON.stringify({ sha, ...result }, null, 2));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
