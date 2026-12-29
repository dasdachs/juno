import { readFileSync } from 'node:fs';
import { checkManifest, checkTitle } from './commit-policy.mjs';
import { commitSha, git } from './git.mjs';

const cwd = process.cwd();
const { pull_request: pr } = JSON.parse(readFileSync(process.argv[2], 'utf8'));
if (!pr || typeof pr.title !== 'string' || /[\r\n]/.test(pr.title)) throw new Error('Expected a pull request with one title');
await checkTitle(pr.title);
const base = commitSha(cwd, pr.base.sha);
const head = commitSha(cwd, pr.head.sha);
checkManifest(git(cwd, 'merge-base', base, head), head, cwd);
