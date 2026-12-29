import { execFileSync } from 'node:child_process';
import { isFullSha } from './build-label.mjs';

export function git(cwd, ...args) {
  return execFileSync('git', args, { cwd, encoding: 'utf8', maxBuffer: 16 * 1024 * 1024 }).trimEnd();
}

export function commitSha(cwd, sha) {
  if (!isFullSha(sha) || git(cwd, 'rev-parse', '--verify', `${sha}^{commit}`) !== sha) {
    throw new Error('Expected a full Git commit SHA');
  }
  return sha;
}

export function firstParentRange(cwd, base, head) {
  commitSha(cwd, base);
  commitSha(cwd, head);
  const chain = git(cwd, 'rev-list', '--first-parent', head).split('\n');
  const index = chain.indexOf(base);
  if (index < 0) throw new Error('The base must be on the first-parent history of the target');
  return chain.slice(0, index).reverse();
}
