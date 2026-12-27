# Reporting & CI

Read when touching Allure output, the GitHub Pages site, or `.github/workflows/`.
For the emulator side of the mobile job, see [`mobile-maestro.md`](mobile-maestro.md).

## Workflows

| Workflow | Runs | What |
|---|---|---|
| `lanternreach-regression.yml` | nightly `0 13 * * *` (9 pm MYT) + "Run workflow" (inputs `ref`, `suite`: all / web / android) | 4 web shards + Android (APK built, Maestro on an emulator) → one Pages site |
| `api-tests.yml` | pull requests + by hand | API demo; artifacts only, not published |
| `performance-tests.yml` | by hand (`scenario` input) | k6 demo |

No pull-request trigger runs the Lanternreach suite: the nightly is the regression, sized for the
free plan (public repo, standard runners, 6 jobs at once).

## The nightly (`lanternreach-regression.yml`)

```
web (shard 1/4 … 4/4) ─┐
mobile (APK + Maestro) ─┼─► report ─► gh-pages: /lanternreach/web/, /lanternreach/mobile/, dashboard /
keepalive (schedule) ───┘ (independent)
```

- **Getting the game.** `actions/checkout` of `alanchan-kl/lanternreach` at `GAME_REF`
  (`inputs.ref || 'master'`) into `.targets/lanternreach`, with the `LANTERNREACH_TOKEN` secret
  (fine-grained, Lanternreach only, Contents: read) and `persist-credentials: false`. The token
  is never echoed; spectra's logs and reports are public.
- **Web job.** `SYSTEM=lanternreach`, `LANTERNREACH_DIR=$GITHUB_WORKSPACE/.targets/lanternreach`,
  Node 24; `npm ci && npm run build` in the game; `bddgen`; `playwright test
  --project=lanternreach-390 --project=lanternreach-360 --shard=N/4`. 2 workers and 1 retry on
  CI. Uploads `allure-results-web-lanternreach-N` and `playwright-report-lanternreach-N`
  (14 days; the HTML report embeds traces).
- **One suite by hand.** "Run workflow" with `suite: web` or `android` runs just that job and
  publishes just that platform; the other platform's report stays as it was.
- **Report job** runs even when a suite failed (`!cancelled()`), publishes, and then **fails the
  run** if web or mobile was not `success`, so the nightly alert fires.
- **Keepalive.** GitHub disables schedules after 60 days without a commit; on scheduled runs a
  job calls `PUT …/actions/workflows/lanternreach-regression.yml/enable` to reset that.
- `concurrency: lanternreach-regression` — a manual run never races the nightly to deploy.
- **Permissions** are read-only by default; only `report` (Pages deploy, artifact clean-up) and
  `keepalive` get write scopes. Spectra checkouts use `persist-credentials: false`, because the
  web and mobile jobs run third-party install scripts.
- **Framework checks** (`pnpm test:framework`: Gherkin linter, selector helpers) run in web
  shard 1 nightly and on every pull request (`api-tests.yml`).
- **The game must carry the test ids the suite uses.** The nightly tests the game's `master`; a
  page-object change that needs a new testid lands in the game first (or dispatch with `ref` set
  to the game branch that has it), or most scenarios time out waiting for it.
- **Publishing from a feature branch works too** (it pushes `gh-pages`), so a "Run workflow" on
  a spectra branch replaces that project's live report: run by hand from `master` unless you mean to.

## The report site: one folder per project

Pages serves the `gh-pages` branch. Every project publishes into its own folders; nothing else
changes when it does.

| Path | What |
|---|---|
| `/` | Dashboard: one card per project, each platform's status, counts, app ref/commit, last run, CI run link (`scripts/pages/dashboard.mjs`, from `projects.json`) |
| `/<project>/web/` | Playwright + `allure-playwright`: Gherkin steps, Behaviors by feature/story, traces, screenshots |
| `/<project>/mobile/` | Maestro → JUnit: flat cases, no steps (JUnit carries none) |
| `/web/`, `/mobile/` | Redirects to `/lanternreach/…` (the old addresses) |

- **Publishing** is the composite action `.github/actions/publish-report` (inputs `project`,
  `platform`, `results`, `ref`, `commit`, `token`), which runs `scripts/pages/publish.sh`: clone
  `gh-pages`, seed Allure history from that platform's own folder, `allure generate` into
  `<project>/<platform>/`, update the dashboard, and force-push **one fresh commit** with a lease
  on the commit it started from. The branch never grows; if another project published in
  between, the push is refused and the publish starts again from the new state (4 attempts).
  The job needs only `contents: write`.
- **Merge.** `download-artifact` with `merge-multiple` into `allure-results-web/` (4 shards;
  Allure result files have unique names) and `allure-results-mobile/`. Maestro `--output`
  filenames must stay unique for the same reason.
- **History/trend** continues from each platform's own folder on `gh-pages` (copied into the
  results before generating), so trends extend run after run.
- **Adding a project:** its workflow's report job calls `publish-report` once per platform with
  its project name. The dashboard picks it up; nothing else changes.
- **Environment widget.** Web: `fixtures/global-setup.ts` writes `environment.properties` from
  `getConfig()`; the report job appends `Game.Ref`, `Spectra.Commit`, `CI.Run`. Mobile:
  `Platform`, `Mobile.App` and the same provenance.
- **`executor.json`** per report: build link and labelled trend points.
- **Behaviors tab**: the auto fixture in `common/fixtures/base.ts` labels each scenario
  `epic` = Module (feature folder), `feature` = Feature, `story` = Scenario via `allure-js-commons`.
- **Suites tab**: the same fixture sets Project → Module → Feature, where Project is the project's
  `metadata.reportName` ("Lanternreach · iPhone size (390×844)"); without it Allure shows the raw
  project name and the generated spec path. Spectra's own checks (`framework/test.ts`) read
  "Spectra self-checks → Feature files / Page objects → <standard>"; they run in web shard 1. `@allure.label.*` tags do
  NOT work through playwright-bdd.
- **Retries** happen inside the run (Playwright `retries: 1` on CI), so Allure shows them under
  Retries and flags flaky tests; the build adds one trend point.

**Local** `pnpm report` builds one report from `allure-results/` as a dev convenience.

## Owner set-up (once)

1. Fine-grained token: Lanternreach only, Contents: Read-only → spectra secret `LANTERNREACH_TOKEN`.
2. Spectra → Settings → Pages → Source: **Deploy from a branch**, branch `gh-pages`, folder `/ (root)`
   (the branch exists after the first publish).
3. Scheduled and manual workflows run from the default branch only.
