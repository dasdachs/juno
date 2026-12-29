# GitHub Previews and SemVer Releases Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let agents hand back public feature URLs, make production builds report their SemVer tag, and leave a tested Forgejo setup ready for a future migration.

**Architecture:** GitHub is the only active forge. GitHub Actions checks code and drives trusted releases; a separate Git-connected Pages Free project creates public feature previews. Node scripts own commit policy and build metadata so the staged Forgejo workflows use the same behavior.

**Tech Stack:** Node 24, React, Vite, Vitest, Playwright, Commitlint, semantic-release, GitHub Actions, Forgejo Actions, Cloudflare Pages.

**Spec:** [Preview and release design](../specs/2026-11-29-preview-and-release-design.md).

## Global Constraints

- GitHub owns production and feature previews; Forgejo publishing is inactive until migration. Previews are public without sign-in; source repository stays private. No new paid hosting or CI plan.
- `main` is proposed, not verified. Keep the new production publisher disabled until the live branch and release baseline are verified. No pushes, real tags, provisioning or changes to the live production path in this implementation.
- No production credentials in a preview repo, PR job, or agent's environment. No npm publishing or generated release commits. Do not alter storage, encryption, onboarding, or browser network permissions.
- Implement on a clean branch from the current committed base, separate from the dirty calendar worktree. Copy in only this plan and its spec. Calendar E2E already exists in `preview/calendar-ux`; CI runs it when that script is present, without importing those uncommitted changes into this branch.

## Review Focus

- A malformed release version or missing Cloudflare commit SHA fails its build rather than identifying an unversioned asset as production or a preview (Task 1).
- Publishing catches an invalid older commit even if the most recent commit is valid; pre-activation legacy titles remain untouched (Task 2).
- A check attached to a different SHA or a failed Cloudflare status is never reported as a successful feature deployment (Task 3).
- A failed build does not create a tag; a failed deployment after tagging can retry the exact version without moving a tag or rolling back production by accident (Task 4).
- An inactive Forgejo installation cannot publish; an enabled preview publisher cannot run feature code with its Cloudflare secret (Task 5).

---

### Task 1: Build metadata and Settings → About

**Files:** Create `scripts/ci/build-label.mjs` and `scripts/ci/build-label.test.mjs`; modify `vite.config.ts`, `src/vite-env.d.ts`, `src/components/settings/AboutCard.tsx`, `src/pages/SettingsPage.test.tsx`, `package.json`.

**Produces:** `resolveBuildLabel(env): string`; `JUNO_BUILD_KIND=release|preview`, `JUNO_VERSION=X.Y.Z`, `JUNO_BUILD_SHA=<full git SHA>` for explicit CI builds. On Pages, use `CF_PAGES_BRANCH` and `CF_PAGES_COMMIT_SHA` for the Git integration.

- [ ] **Write tests:** assert default `Development build`, release `Version 1.2.3`, and `Preview · a1b2c3d` from a valid full commit SHA. Assert malformed or missing version/SHA throws for declared build types; assert `CF_PAGES_BRANCH=preview/calendar-ux` without a SHA throws. Add a Settings assertion for the development label under the normal Vitest config.
- [ ] **Run red:** `node --test scripts/ci/build-label.test.mjs` and `npm run test:run -- src/pages/SettingsPage.test.tsx`; expect missing module and hard-coded label failures.
- [ ] **Implement:** resolve explicit build kind first, then Pages preview branch, then development. Validate a stable canonical numeric SemVer triplet for releases, and 40/64 lowercase hex for commit IDs. Reject unknown explicit kinds. Embed the resolved string as `__JUNO_BUILD_LABEL__` via Vite and display it in `AboutCard`; never expose the environment object. Add `npm run test:ci` for `node --test scripts/ci/*.test.mjs`.
- [ ] **Run green:** both targeted test commands; run real preview and release builds and check their JS assets contain the expected label, retain the existing security headers, and do not contain the other's label or a token. Run `npm run lint` and inspect the diff.

### Task 2: One commit and version policy on both forges

**Files:** Create `commitlint.config.mjs`, `scripts/ci/commit-policy.mjs`, `scripts/ci/commit-policy.test.mjs`, `release.config.mjs`; modify `package.json`, `package-lock.json`.

**Produces:** `npm run check:commits -- <base> <head>` validates every commit message in that Git range and ensures root package version fields have not changed. `npm run check:title` reads one PR title from stdin; `npm run check:manifest -- <base> <head>` checks the PR's net root manifest version fields. Commitlint and the semantic-release analyzer and notes generator share the Conventional Commits preset.

- [ ] **Write tests:** use a disposable Git repository to check `fix:`, `perf:`, `feat:`, `feat!:` and `BREAKING CHANGE:`; assert patch/patch/minor/major/major via the analyzer and no release for `docs:`, `chore:` and `test:`. Verify an invalid commit between `<base>` and `<head>` fails even if `<head>` is valid, a legacy commit excluded by `<base>` does not block, and package/lock version changes fail even under a valid title. Validate PR titles as stdin data, including punctuation and shell metacharacters.
- [ ] **Run red:** `node --test scripts/ci/commit-policy.test.mjs`; expect missing entry points. Then install pinned local dev tooling (Commitlint, semantic-release, official `exec` plugin and shared preset) with Node 24, updating only the intended manifest and lockfile entries.
- [ ] **Implement:** check Git arguments and use subprocess argument arrays. For each first-parent release-branch commit, run Commitlint on its full message, and check `package.json` and the root `package-lock.json` version fields against its parent so reverting a manual bump later cannot hide it. PR policy lints the squash title and checks the PR's net package-version changes; do not reject unsquashed WIP messages. Explicitly set branch `main`, tag format `v${version}`, analyzer and notes preset, and omit the default npm plugin. Pin compatible dependencies for Node 24.
- [ ] **Run green:** `npm run test:ci`; exercise `npm run check:title` with a valid and invalid title; verify `npm ci` reproduces the tooling versions.

### Task 3: GitHub checks and public preview handoff

**Files:** Create `.github/workflows/checks.yml`, `scripts/ci/preview-result.mjs` and `.test.mjs`, `docs/PREVIEW_DEPLOYMENTS.md`; modify `docs/DEPLOYMENT.md`. Preserve the existing production deploy job for now.

**Consumes:** Task 1 build labels and Task 2 title check. **Produces:** a read-only GitHub check on PRs to `main` and pushes to `feature/**`; a preview result lookup that takes a repository, a full commit SHA, expected Pages project and branch alias, with an optional read-only GitHub token for private repository metadata.

- [ ] **Write tests:** assert a successful deployment check for the requested SHA and HTTPS Pages hostname returns the exact deployment URL; rejected/queued/wrong SHA or unexpected hostname is not success. A successful check that provides no qualifying hash URL can return a separately labeled moving alias only after successful signed-out verification. Assert workflow source is read-only, has no Cloudflare secret, and does not use `pull_request_target`.
- [ ] **Run red:** `npm run test:ci`; expect missing workflow and preview lookup.
- [ ] **Implement:** checkout without persisted credentials; run `npm ci`, lint, unit tests, CI script tests and build on Node 24; run Chromium Playwright with synthetic fixtures when the E2E script exists. Read the PR title and base/head SHAs from event data, never by interpolating them into shell code. Run both title and net manifest policy on PRs, including title edits. Use cancellation for stale feature check runs. Do not duplicate a production publisher here. Test check-result lookup against captured response shapes in fixtures, not a private account.
- [ ] **Document:** private preview repo, Pages Git integration, only `preview/*` builds, default-branch auto builds off, Access off, output `dist`, supported Node 24, zero-spend cap. Require the same verified SHA for a handoff, add the reusable agent prompt, and distinguish checked `feature/*` pushes from ready `preview/*` pushes. The branch-prefix policy is not a Cloudflare CI gate. On missing exact URL, return the successful check's URL and the explicitly moving verified alias, never a guessed hash. Keep the current deploy job and avoid duplicating PR checks when the new required check replaces the old one.
- [ ] **Run green:** `npm run test:ci`, workflow validation using `actionlint`, and a mocked handoff with no network. Leave the real GitHub→Pages connection listed as pending provisioning.

### Task 4: Trusted semantic-release on GitHub, disabled by default

**Files:** Create `.github/workflows/release.yml`, `scripts/ci/release.mjs` and `.test.mjs`, `scripts/ci/release-build.mjs`; modify `release.config.mjs`, `.github/workflows/deploy.yml`, `package.json`, `docs/DEPLOYMENT.md`.

**Consumes:** Task 1 labels and Task 2 commit policy. **Produces:** production artifact in `dist/`; semantic-release tag `vX.Y.Z` and GitHub Release notes; protected manual redeploy of the latest authorized tag. Add `JUNO_RELEASES_ENABLED=true` as the explicit GitHub cutover switch, with `JUNO_RELEASE_BASE_SHA` as the verified legacy baseline.

- [ ] **Write tests:** use an isolated bare local Git remote (never the project's origin) for first release `v1.0.0`, then patch/minor/major increments and no release on docs-only commits. Model a failed versioned build (no tag), deployment failure after tagging (retry same SHA/version, no new tag), mismatched or old retry inputs, and disabled release or non-`main` event (no tag or deploy). Stub production endpoints; keep semantic-release's real analyzer and tag behavior under test.
- [ ] **Run red:** `npm run test:ci`; expect missing release orchestration and safeguards.
- [ ] **Implement:** isolate the release workflow to trusted `main` pushes and `main`-ref dispatch; read-only checks before the release job, `contents: write` only on the trusted release job, through a production environment restricted to `main` where available. Require `JUNO_RELEASES_ENABLED=true` before starting the job and validate activation base and release history. Lint from the newer of an eligible release tag and the verified legacy activation SHA (both must lie on `main`'s first-parent history). On untagged activation, skip non-release changes rather than letting older legacy commits alone cause a first tag. Pass `${nextRelease.version}` to the official `exec` prepare plugin and run the versioned build before tagging; validate the expected version label in `dist` and only then publish. Use `@semantic-release/github` for notes and disable unrelated issue/PR labeling and comments. Invoke production deploy in the same run only for a versioned artifact and an authorized source SHA; don't rely on an automatic-token tag event. Use one production concurrency group for both release and retry, and reject stale run SHAs before release publication.
- [ ] **Implement retry and cutover:** manual retry takes `tag` and `sha`; require the latest authorized `vX.Y.Z` tag on `main` and exact commit equality, and re-run checks/build at that SHA without re-tagging. If the tag exists but GitHub Release publication failed, document maintainer recovery of the missing Release from the same tag before retry, with no forced tag updates. Keep old production behavior while the switch is unset. At cutover disable the old publisher when the new path enables, and require verifying live Cloudflare production branch/project and any additional Git-integrated publisher first. Record branch protection, squash-title settings, tag protection and token requirements as maintainer actions, not as completed configuration.
- [ ] **Run green:** `npm run test:ci`, `actionlint`, repeat the disposable Git release sequence, and check no real Git refs, remotes or deployment settings changed.

### Task 5: Staged Forgejo workflows and verification

**Files:** Create `.forgejo/workflows/checks.yml`, `preview.yml`, `release.yml`, `scripts/ci/forgejo-workflows.test.mjs`, `docs/FORGEJO_MIGRATION.md`; update `docs/PREVIEW_DEPLOYMENTS.md`.

**Consumes:** Tasks 1–4 shared scripts; Forgejo-only values stay in its documented repository config. **Produces:** workflow templates that can be enabled on Codeberg later, but cannot deploy from forks, on default settings, or through GitHub.

- [ ] **Write tests:** verify Forgejo publisher jobs require explicit activation and trusted dispatch; preview uploader uses a validated artifact from the same successful run, does not check out/build feature code with secrets, and explicitly pins preview project and nonproduction branch; release path cannot call the GitHub Release API.
- [ ] **Run red:** `npm run test:ci`; expect missing Forgejo workflows.
- [ ] **Implement:** use explicit Forgejo-supported events and a Node 24 runner label mapped during setup; validate config against official Forgejo Actions docs. Use the same scripts for PR/push checks. Stage a trusted publish path in a maintainer-only Forgejo repository; keep the template here, inert until that publisher repository is configured. A dispatch ref check is not a boundary if feature authors can push workflow changes. Use a read-only token for the source repo to verify the approved check run and artifact identity (commit and run), upload static `dist/` with Wrangler without executing artifact contents, and return its real URL. Provision Pages Edit in a preview-only Cloudflare account, not the account that owns production. Staged Forgejo release configuration shares the parser, tag and artifact logic without the GitHub plugin. Document runner registration and isolation, eligible hosted alternatives, license confirmation, migrating tags and semantic-release Git notes, disabling the GitHub writer first, and hosted smoke tests. Do not create a Codeberg account/repo or run its publisher here.
- [ ] **Run green:** CI script tests and a Forgejo workflow parser/dry run if available. If no authenticated Forgejo runner is available, report the runner verification as pending rather than claiming a live pass.
- [ ] **Final local verification:** `npm run lint`, `npm run test:run`, `npm run test:ci`, `npm run build`, targeted preview/release build checks, `actionlint`, and `git diff --check`. Run `npm run test:e2e` on an isolated integration of the calendar branch when available. Independently review release/preview trust boundaries. Leave workflows disabled for new production publication and leave the branch for user review; do not push, tag or deploy.
