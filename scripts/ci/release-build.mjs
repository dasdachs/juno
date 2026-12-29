import { execFileSync } from 'node:child_process';
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { join } from 'node:path';
import { isStableVersion } from './build-label.mjs';

export function withoutPublishCredentials(env = process.env) {
  const clean = { ...env };
  for (const key of ['GH_TOKEN', 'GITHUB_TOKEN', 'FORGEJO_TOKEN', 'GIT_CREDENTIALS', 'CLOUDFLARE_API_TOKEN']) delete clean[key];
  return clean;
}

export function buildRelease(version, cwd = process.cwd()) {
  if (!isStableVersion(version)) throw new Error('Expected a stable release version');
  const env = { ...withoutPublishCredentials(), JUNO_BUILD_KIND: 'release', JUNO_VERSION: version };
  execFileSync('npm', ['run', 'build'], { cwd, env, stdio: 'inherit' });
  const entry = readFileSync(join(cwd, 'dist/index.html'), 'utf8');
  const assets = join(cwd, 'dist/assets');
  const bundle = readdirSync(assets).find((file) => file.endsWith('.js') && entry.includes(`/assets/${file}`));
  if (!bundle || !readFileSync(join(assets, bundle), 'utf8').includes(JSON.stringify(`Version ${version}`))) {
    throw new Error(`The app entry bundle does not display release version ${version}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) buildRelease(process.argv[2]);
