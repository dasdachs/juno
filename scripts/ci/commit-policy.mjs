import { fileURLToPath, pathToFileURL } from 'node:url';
import { text } from 'node:stream/consumers';
import lint from '@commitlint/lint';
import load from '@commitlint/load';
import { commitSha, firstParentRange, git } from './git.mjs';

const root = fileURLToPath(new URL('../../', import.meta.url));
const config = () => load({}, { cwd: root });
let policy;

async function checkMessage(message) {
  if (!message.trim()) throw new Error('Commit message or PR title must not be empty');
  const { rules, parserPreset } = await (policy ??= config());
  const result = await lint(message, rules, { parserOpts: parserPreset.parserOpts, defaultIgnores: false });
  if (!result.valid) {
    throw new Error(`${message.split('\n')[0]}: ${result.errors.map(({ name, message }) => `[${name}] ${message}`).join('; ')}`);
  }
}

export const checkTitle = checkMessage;

export function checkManifest(base, head, cwd = process.cwd()) {
  commitSha(cwd, base);
  commitSha(cwd, head);
  for (const file of ['package.json', 'package-lock.json']) {
    const fields = (sha) => {
      const { version, packages } = JSON.parse(git(cwd, 'show', `${sha}:${file}`));
      return file === 'package.json' ? [version] : [version, packages?.['']?.version];
    };
    if (JSON.stringify(fields(base)) !== JSON.stringify(fields(head))) {
      throw new Error(`Do not change ${file} version fields manually; release tags own the version`);
    }
  }
}

export async function checkRange(base, head, cwd = process.cwd()) {
  let parent = base;
  for (const sha of firstParentRange(cwd, base, head)) {
    const parents = git(cwd, 'show', '-s', '--format=%P', sha).split(' ');
    if (parents.length !== 1) throw new Error(`${sha}: use squash merges on the release branch`);
    await checkMessage(git(cwd, 'show', '-s', '--format=%B', sha));
    checkManifest(parent, sha, cwd);
    parent = sha;
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [mode, base, head] = process.argv.slice(2);
  try {
    if (mode === 'title') {
      const title = (await text(process.stdin)).replace(/\r?\n$/, '');
      if (title.includes('\n') || title.includes('\r')) throw new Error('Expected one PR title');
      await checkTitle(title);
    } else if (mode === 'range') await checkRange(base, head);
    else if (mode === 'manifest') checkManifest(base, head);
    else throw new Error('Expected title, range or manifest');
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
