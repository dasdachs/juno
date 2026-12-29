import { appendFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';
import { analyzeCommits } from '@semantic-release/commit-analyzer';
import semanticRelease from 'semantic-release';
import { analyzerOptions, releaseConfig } from '../../release.config.mjs';
import { isReleaseVersion, isStableVersion } from './build-label.mjs';
import { checkRange } from './commit-policy.mjs';
import { commitSha, firstParentRange, git } from './git.mjs';
import { buildRelease, withoutPublishCredentials } from './release-build.mjs';

const releaseRefs = ['refs/heads/main', 'refs/heads/develop'];
const productionRepo = 'dasdachs/juno';

export function canPublish(env, ref, event) {
  return env.JUNO_RELEASES_ENABLED === 'true' && releaseRefs.includes(ref) && ['push', 'workflow_dispatch'].includes(event);
}

/**
 * Betas use the live site until a stable version exists, so testers keep their
 * data (it belongs to the site's address). After that they get the Pages
 * branch address and cannot replace the stable app.
 */
export function deployBranch(cwd, branch) {
  const hasStable = git(cwd, 'tag', '--list', 'v*').split('\n').some((tag) => isStableVersion(tag.slice(1)));
  return branch === 'develop' && hasStable ? 'develop' : 'main';
}

function latestTag(cwd, head, branch) {
  commitSha(cwd, head);
  const chain = new Set(git(cwd, 'rev-list', '--first-parent', head).split('\n'));
  const accepts = branch === 'develop' ? isReleaseVersion : isStableVersion;
  // The suffix setting sorts v1.0.0-beta.N before v1.0.0, as SemVer does
  const tag = git(cwd, '-c', 'versionsort.suffix=-beta', 'tag', '--merged', head, '--sort=-version:refname', '--list', 'v*')
    .split('\n').find((candidate) => accepts(candidate.slice(1)));
  if (tag && !chain.has(git(cwd, 'rev-parse', `refs/tags/${tag}^{commit}`))) {
    throw new Error('The latest release tag is not on the first-parent history of the release branch');
  }
  return tag;
}

export async function planRelease({ cwd, base, head, branch }) {
  const range = firstParentRange(cwd, base, head);
  const tag = latestTag(cwd, head, branch);
  const tagged = tag && git(cwd, 'rev-parse', `refs/tags/${tag}^{commit}`);
  if (tagged && tagged !== base && !range.includes(tagged)) {
    throw new Error('The current release tag predates activation; use the real release tag commit as the baseline');
  }
  const start = tagged ?? base;
  await checkRange(start, head, cwd);
  const commits = firstParentRange(cwd, start, head).map((sha) => ({ message: git(cwd, 'show', '-s', '--format=%B', sha) }));
  return analyzeCommits(analyzerOptions, { commits, cwd, logger: { log() {} } });
}

export function validateRetry({ cwd, tag, sha, tip, base, branch }) {
  if (typeof tag !== 'string' || !tag.startsWith('v') || !isReleaseVersion(tag.slice(1))) {
    throw new Error('Retry requires a vX.Y.Z or vX.Y.Z-beta.N tag and commit');
  }
  commitSha(cwd, sha);
  if (tag !== latestTag(cwd, tip, branch)) throw new Error('Retry only accepts the latest release tag on its branch');
  if (git(cwd, 'rev-parse', `refs/tags/${tag}^{commit}`) !== sha) throw new Error('Retry tag and commit do not match');
  if (base && !firstParentRange(cwd, base, tip).includes(sha)) throw new Error('Retry cannot redeploy a tag from before activation');
  return tag.slice(1);
}

export async function rebuildTaggedRelease({ cwd, sha, version, build = buildRelease }) {
  git(cwd, 'checkout', '--detach', commitSha(cwd, sha));
  execFileSync('npm', ['ci', '--no-audit', '--no-fund'], {
    cwd, env: withoutPublishCredentials(), stdio: 'inherit',
  });
  await build(version, cwd);
}

async function readTip({ forge, repo, server, api, token, branch }) {
  const path = forge === 'github' ? `git/ref/heads/${branch}` : `branches/${branch}`;
  const response = await fetch(`${api}/repos/${repo}/${path}`, {
    headers: { Authorization: `${forge === 'github' ? 'Bearer' : 'token'} ${token}` },
    signal: AbortSignal.timeout(15_000), redirect: 'error',
  });
  if (!response.ok) throw new Error(`${server} could not confirm the live ${branch} ref (HTTP ${response.status})`);
  const body = await response.json();
  return forge === 'github' ? body.object?.sha : body.commit?.id;
}

async function run({ forge, mode, tag, sha, env = process.env, cwd = process.cwd() }) {
  const github = forge === 'github';
  if (!github && forge !== 'forgejo') throw new Error('Expected github or forgejo');
  if (!canPublish(env, env.JUNO_REF, env.JUNO_EVENT)) throw new Error('Release publishing is disabled or this is not an authorized release branch run');
  const branch = env.JUNO_REF.slice('refs/heads/'.length);
  const { JUNO_REPOSITORY: repo, JUNO_SERVER_URL: server, JUNO_API_URL: api, JUNO_RELEASE_BASE_SHA: base } = env;
  if (github && (repo !== productionRepo || server !== 'https://github.com' || api !== 'https://api.github.com')) throw new Error('Not the production GitHub repository');
  if (!github && (repo !== env.JUNO_FORGEJO_RELEASE_REPO || !repo || server !== 'https://codeberg.org' || api !== 'https://codeberg.org/api/v1')) throw new Error('Not the configured Codeberg release repository');
  const token = github ? env.GITHUB_TOKEN : env.FORGEJO_TOKEN;
  const output = env.GITHUB_OUTPUT ?? env.FORGEJO_OUTPUT;
  if (!token || !output) throw new Error('Expected scoped release token and Actions output file');
  const live = () => readTip({ forge, repo, server, api, token, branch });
  const head = git(cwd, 'rev-parse', 'HEAD');
  const tip = commitSha(cwd, await live());
  if (head !== tip) throw new Error(`Stale release run: the checked commit is not the current ${branch} head`);
  firstParentRange(cwd, base, tip);
  let version;
  if (mode === 'retry') {
    if (env.JUNO_EVENT !== 'workflow_dispatch') throw new Error('Retry requires manual dispatch');
    version = validateRetry({ cwd, tag, sha, tip, base, branch });
    await rebuildTaggedRelease({ cwd, sha, version });
    if (await live() !== tip) throw new Error('The branch moved during the retry; dispatch again');
  } else if (mode === 'release') {
    if (env.JUNO_EVENT !== 'push') throw new Error('Normal releases require a push event');
    if (!await planRelease({ cwd, base, head, branch })) return;
    if (await live() !== head) throw new Error('The branch moved before release publication');
    const result = await semanticRelease({ ...releaseConfig({ forge }), repositoryUrl: `${server}/${repo}.git` }, { cwd });
    if (!result) throw new Error('semantic-release did not publish the expected release');
    ({ version } = result.nextRelease);
    sha = head;
  } else throw new Error('Expected release or retry');
  appendFileSync(output, `version=${version}\nsha=${sha}\ndeploy_branch=${deployBranch(cwd, branch)}\n`);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [forge, mode, tag, sha] = process.argv.slice(2);
  await run({ forge, mode, tag, sha });
}
