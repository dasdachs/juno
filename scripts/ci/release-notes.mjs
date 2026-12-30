import { isReleaseVersion } from './build-label.mjs';
import { git } from './git.mjs';

const ORDER = ['feat', 'fix', 'perf'];

/**
 * What a release changes, for the app to show: the titles of its `feat`, `fix`
 * and `perf` commits since the release before it, features first. Empty for any
 * other build. Reads git only, so a redeployed tag gets the same notes.
 * @param {Record<string, string | undefined>} env
 */
export function resolveReleaseNotes(env, cwd = process.cwd()) {
  if (env.JUNO_BUILD_KIND !== 'release') return [];
  // The suffix setting sorts v1.0.0-beta.N before v1.0.0, as SemVer does
  const previous = git(cwd, '-c', 'versionsort.suffix=-beta', 'tag', '--merged', 'HEAD', '--sort=-version:refname', '--list', 'v*')
    .split('\n').find((tag) => tag !== `v${env.JUNO_VERSION}` && isReleaseVersion(tag.slice(1)));
  if (!previous) return [];

  const notes = git(cwd, 'log', '--first-parent', '--format=%s', `${previous}..HEAD`).split('\n')
    .map((title) => title.match(/^(feat|fix|perf)(?:\([^)]*\))?!?: (.+)$/))
    .filter((match) => match !== null)
    .sort((a, b) => ORDER.indexOf(a[1]) - ORDER.indexOf(b[1]))
    // GitHub appends the pull request number to a squash title
    .map(([, , text]) => text.replace(/ \(#\d+\)$/, ''))
    .map((text) => text[0].toUpperCase() + text.slice(1));
  return [...new Set(notes)];
}
