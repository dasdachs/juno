import { expect, it } from 'vitest';
import { checkPasswordStrength } from './passwordPolicy';

it.each([
  ['Sh0rt!pw', /at least 12/],
  ['passwordpassword', /too easy to guess/],
  ['violet harbor tractor mellow quartz', null],
])('judges %s', (password, problem) => {
  if (problem) expect(checkPasswordStrength(password)).toMatch(problem);
  else expect(checkPasswordStrength(password)).toBeNull();
});
