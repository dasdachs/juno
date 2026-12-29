import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { parse } from 'yaml';
import { releaseConfig } from '../../release.config.mjs';

const workflow = (forge, name) => parse(readFileSync(new URL(`../../.${forge}/workflows/${name}.yml`, import.meta.url), 'utf8'));
const stepSecrets = (steps) => steps.filter(({ env }) => Object.values(env ?? {}).some((value) => String(value).includes('secrets.')));

test('GitHub and Forgejo verification can run on PRs without a publisher secret', () => {
  const github = workflow('github', 'checks');
  const forgejo = workflow('forgejo', 'checks');
  assert.ok(github.on.pull_request);
  assert.equal(github.on.pull_request_target, undefined);
  assert.deepEqual(github.permissions, { contents: 'read' });
  assert.ok(forgejo.on.pull_request);
  assert.deepEqual(stepSecrets(forgejo.jobs.verify.steps), []);
  assert.equal(forgejo.jobs.verify.steps[0].with['persist-credentials'], false);
});

test('one required check covers every GitHub job, and a title edit repeats only the title check', () => {
  const checks = workflow('github', 'checks');
  const title = workflow('github', 'title');
  const { verify, ...jobs } = checks.jobs;
  assert.deepEqual(verify.needs, Object.keys(jobs));
  assert.equal(verify.if, 'always()');
  for (const name of verify.needs) assert.ok(Object.values(verify.steps[0].env).includes(`\${{ needs.${name}.result }}`));
  // Only pull requests may skip the browser tests; a release never does
  assert.equal(jobs.browser.if, "github.event_name != 'pull_request'");
  assert.equal(verify.steps[0].env.BROWSER_EXPECTED, "${{ github.event_name == 'pull_request' && 'skipped' || 'success' }}");
  assert.equal(checks.on.pull_request.types.includes('edited'), false);
  assert.ok(title.on.pull_request.types.includes('edited'));
  assert.equal(title.on.pull_request_target, undefined);
  assert.deepEqual(title.permissions, { contents: 'read' });
  for (const { steps } of [...Object.values(jobs), title.jobs.title]) {
    assert.deepEqual(stepSecrets(steps), []);
    assert.equal(steps[0].with['persist-credentials'], false);
  }
});

test('publishers are staged and cannot be reached via ordinary PR or preview events', () => {
  const github = workflow('github', 'release');
  const forgejo = workflow('forgejo', 'release');
  const preview = workflow('forgejo', 'preview');
  for (const release of [github, forgejo]) {
    assert.ok(release.on.workflow_dispatch);
    assert.equal(release.on.pull_request, undefined);
    assert.match(release.jobs.verify.if, /ENABLED == 'true'/);
    assert.equal(release.jobs.release.needs, 'verify');
    assert.equal(release.concurrency['cancel-in-progress'], false);
  }
  assert.deepEqual(github.on.push.branches, ['main']);
  assert.deepEqual(forgejo.on.push.branches, ['main']);
  // One publisher: nothing else in .github may hold the Cloudflare token
  const others = readdirSync(new URL('../../.github/workflows/', import.meta.url)).filter((name) => name !== 'release.yml');
  assert.deepEqual(others.sort(), ['checks.yml', 'title.yml']);
  const releaseStep = github.jobs.release.steps.find(({ id }) => id === 'release');
  assert.ok(releaseStep.env.GITHUB_TOKEN);
  assert.equal(releaseStep.env.GH_TOKEN, undefined);
  assert.deepEqual(Object.keys(preview.on), ['workflow_dispatch']);
  assert.match(preview.jobs.publish.if, /JUNO_FORGEJO_PREVIEWS_ENABLED == 'true'/);
  assert.match(preview.jobs.publish.if, /JUNO_FORGEJO_PUBLISHER_REPO/);
  assert.equal(preview.jobs.publish.steps[0].with.ref, undefined);
  assert.equal(stepSecrets(preview.jobs.publish.steps).length, 1);
  assert.equal(stepSecrets(preview.jobs.publish.steps)[0].run, 'node scripts/ci/forgejo-preview.mjs');
  assert.equal(releaseConfig({ forge: 'forgejo' }).plugins.some(([plugin]) => plugin.includes('github')), false);
  assert.equal(releaseConfig({ forge: 'github' }).plugins.some(([plugin]) => plugin.includes('github')), true);
});
