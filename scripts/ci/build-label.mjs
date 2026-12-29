export const isStableVersion = (value) => typeof value === 'string' && /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)(?![\s\S])/.test(value);
export const isFullSha = (value) => typeof value === 'string' && /^(?:[0-9a-f]{40}|[0-9a-f]{64})(?![\s\S])/.test(value);

/** @param {Record<string, string | undefined>} env */
export function resolveBuildLabel(env) {
  switch (env.JUNO_BUILD_KIND) {
    case 'release': {
      if (!isStableVersion(env.JUNO_VERSION)) throw new Error('JUNO_VERSION must be a stable SemVer version');
      return `Version ${env.JUNO_VERSION}`;
    }
    case 'preview':
      return previewLabel(env, 'JUNO_BUILD_SHA');
    case undefined:
      return env.CF_PAGES_BRANCH?.startsWith('preview/')
        ? previewLabel(env, 'CF_PAGES_COMMIT_SHA') : 'Development build';
    default:
      throw new Error('JUNO_BUILD_KIND must be release or preview');
  }
}

/** @param {Record<string, string | undefined>} env @param {string} key */
function previewLabel(env, key) {
  const sha = env[key];
  if (!isFullSha(sha)) throw new Error(`${key} must be a full Git commit SHA`);
  return `Preview · ${sha.slice(0, 7)}`;
}
