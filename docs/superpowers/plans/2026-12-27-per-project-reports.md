# Per-project reports Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Publish each project's Allure reports to its own folder on a `gh-pages` branch, with a
generated dashboard at `/`, so projects publish independently and never overwrite each other.

**Architecture:** A dependency-free Node module (`scripts/pages/dashboard.mjs`) keeps
`projects.json` and renders `index.html` plus legacy redirects. A composite action
(`.github/actions/publish-report`) clones `gh-pages`, seeds Allure history, generates one
platform's report into `<project>/<platform>/`, updates the dashboard, and force-pushes one fresh
commit with a lease, retrying on a lost race. The nightly's report job calls it per platform.

**Tech Stack:** Node 24 (plain `.mjs`), Allure CLI (`pnpm exec allure`), GitHub Actions composite
action, Playwright test runner for the module's tests (spectra `framework` project).

**Spec:** `docs/superpowers/specs/2026-12-27-per-project-reports-design.md`

## Global Constraints

- Site layout: `index.html`, `projects.json`, `.nojekyll`, `<project>/<platform>/`, legacy
  `web/index.html` → `lanternreach/web/`, `mobile/index.html` → `lanternreach/mobile/`.
- Status: `failed` when Allure `failed + broken > 0`; `passed` when `total > 0` otherwise;
  `empty` when `total === 0` or the summary is missing.
- The publish job's only write scope is `contents: write`. No `pages`/`id-token` scopes, no
  deploy-pages.
- A one-suite run publishes only the platform that ran; the other platform's folder is untouched.
- The run still fails after publishing when a suite failed (skipped is not a failure).
- `LANTERNREACH_TOKEN` is never used to push; pushes use `github.token`.

## Review Focus

1. A project or branch name containing `<`, `&` or quotes → the dashboard shows it escaped, never
   as markup (Task 1 test `escapes every value`).
2. The report generation produced no `widgets/summary.json` → the entry reads "no results", the
   publish still succeeds (Task 1 test `a missing summary is an empty entry`).
3. First publish, no `gh-pages` branch yet → the action starts from an empty site (Task 2, checked
   by actionlint and the first CI run).
4. Two projects publishing at once → the loser's lease push fails, it re-clones and redoes its
   update; neither project's folder is lost (Task 2 retry loop, `--force-with-lease`).
5. A `suite: web` run → `lanternreach/mobile/` and its dashboard entry stay as they were (Task 1
   test `updating one platform keeps the others`; Task 3 `if:` on the mobile publish).

---

### Task 1: Dashboard module

**Files:**
- Create: `scripts/pages/dashboard.mjs`
- Test: `packages/web/framework/pages-dashboard.test.ts`
- Modify: `packages/web/framework/test.ts` (GUARDS: `'pages-dashboard.test.ts': 'Report site'`)

**Interfaces — Produces:**
- `statusOf(statistic?: {failed,broken,skipped,passed,unknown,total}) → 'passed'|'failed'|'empty'`
- `updateProject(data: {projects: Record<string, Project>}, u: {project, platform, statistic?,
  finishedAt, ref, commit, runUrl}) → data` (pure; returns a new object)
- `renderDashboard(data) → string` (full HTML, every value escaped)
- `redirectPage(target: string) → string`
- CLI: `node scripts/pages/dashboard.mjs update --site <dir> --project <p> --platform <pl>
  --ref <r> --commit <sha> --run-url <url>` reads `<site>/<p>/<pl>/widgets/summary.json`,
  writes `<site>/projects.json`, `<site>/index.html`, `<site>/.nojekyll`, and the legacy redirects
  whose targets exist.

- [ ] Step 1: tests — `statusOf` (failed+broken>0 → failed; total 0 or undefined → empty; else
  passed); `updating one platform keeps the others`; `a missing summary is an empty entry`;
  `renders one card per project with links to each platform and the run`; `escapes every value`
  (`<script>` in a project name appears as `&lt;script&gt;`); `redirectPage` holds a meta refresh
  and a link to the target.
- [ ] Step 2: run `pnpm test:framework` → the new tests fail (module missing).
- [ ] Step 3: implement `scripts/pages/dashboard.mjs`.
- [ ] Step 4: `pnpm test:framework` → all pass.
- [ ] Step 5: commit.

### Task 2: publish-report composite action

**Files:** Create `.github/actions/publish-report/action.yml`

**Interfaces — Consumes:** Task 1's CLI. **Produces:** inputs `project`, `platform`, `results`,
`ref`, `commit`, `run-url`, `token`.

- [ ] Step 1: write the action: clone `gh-pages` (depth 1) into `_pages` or start empty; copy
  `_pages/<project>/<platform>/history` into `<results>/history`; `pnpm exec allure generate
  <results> --clean -o _pages/<project>/<platform>`; run the CLI; commit everything as one
  orphan commit; `git push --force-with-lease=gh-pages:<cloned sha or empty>`; on rejection,
  retry from the clone (3 attempts).
- [ ] Step 2: `actionlint` clean.
- [ ] Step 3: commit.

### Task 3: Nightly uses it; docs

**Files:** Modify `.github/workflows/lanternreach-regression.yml`, `README.md`,
`docs/ARCHITECTURE.md`, `.claude/skills/spectra/references/ci-reporting.md`.

- [ ] Step 1: report job — `if: !cancelled()`; permissions `contents: write`; keep result
  downloads and metadata (`reportUrl` → `<pages>/lanternreach/<platform>/`); drop history seed,
  generate, landing page, stale-artifact, upload-pages and deploy-pages steps and the
  `github-pages` environment; call `publish-report` for web `if: needs.web.result != 'skipped'`
  and for mobile `if: needs.mobile.result != 'skipped'`; final step fails when a result is
  `failure` or `cancelled`. Drop the "only all publishes" wording and input description.
- [ ] Step 2: `actionlint` clean; docs describe the new site, the owner's Pages step and adding a
  project.
- [ ] Step 3: commit; push after local checks (framework, API, parity).
