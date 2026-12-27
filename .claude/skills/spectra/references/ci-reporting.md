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
mobile (APK + Maestro) ─┼─► report ─► Pages: /  /web/  /mobile/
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
- **One suite by hand.** "Run workflow" with `suite: web` or `android` runs just that job; the
  report job is skipped (only full runs publish, so a one-suite run never wipes the other report),
  and the run's own job status and artifacts carry the result.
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
- **Deploys only from the default branch**: the `github-pages` environment rejects deploys from
  other branches, so "Run workflow" on a spectra feature branch goes red at `deploy-pages`.

## Two Allure reports, one Pages site

| Path | Source | Shape |
|---|---|---|
| `/web/` | Playwright + `allure-playwright` | Rich: Gherkin steps, Behaviors by feature/story, traces, screenshots |
| `/mobile/` | Maestro → JUnit | Flat cases, no steps (JUnit carries none) |
| `/` | landing page written by the report job | links both |

- **Merge.** `download-artifact` with `merge-multiple` into `allure-results-web/` (4 shards;
  Allure result files have unique names) and `allure-results-mobile/`. Maestro `--output`
  filenames must stay unique for the same reason.
- **History/trend.** Before `allure generate`, each report's `history/*.json` is fetched from
  its own path on the live site (`$PAGES_URL/web/history/…`), so trends extend nightly. The first
  run 404s harmlessly (`continue-on-error`).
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
- **Re-run safety**: a step deletes any stale `github-pages` artifact before upload.
- **Retries** happen inside the run (Playwright `retries: 1` on CI), so Allure shows them under
  Retries and flags flaky tests; the build adds one trend point.

**Local** `pnpm report` builds one report from `allure-results/` as a dev convenience.

## Owner set-up (once)

1. Fine-grained token: Lanternreach only, Contents: Read-only → spectra secret `LANTERNREACH_TOKEN`.
2. Spectra → Settings → Pages → Source: **GitHub Actions**.
3. Scheduled and manual workflows run from the default branch only.
