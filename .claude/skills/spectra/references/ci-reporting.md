# Reporting & CI orchestration

Read when touching Allure output, the GitHub Pages site, or `.github/workflows/`.
For the emulator side of the mobile job, see [`mobile-maestro.md`](mobile-maestro.md).

## Why there are TWO Allure reports

Web/API and mobile produce **structurally different** Allure results, so they're
published as **two separate reports** on one GitHub Pages site (built by `report.yml`'s
`report` job):

| Path | Source | Shape |
|---|---|---|
| `/web-api/` | Playwright + `allure-playwright` (native) | Rich — real **steps**, feature/story tree, screenshots |
| `/mobile/` | Maestro → JUnit | **Flat** test cases, no steps (JUnit carries none) |
| `/` | — | Landing page linking both |

**Local is different:** `pnpm report` builds **one** unified report from
`allure-results/` as a dev convenience. The split is CI/published-only.

## Web/API report specifics

- **Behaviors tab** (Features by stories): an auto fixture in
  `packages/web/fixtures/test.ts` labels every scenario `feature = <Gherkin Feature>`
  and `story = <Scenario>` via `allure-js-commons` (a direct devDep — the
  non-deprecated API). **`@allure.label.*` tags do NOT work through playwright-bdd.**
- **Environment widget**: `fixtures/global-setup.ts` (config `globalSetup`) writes
  `allure-results/environment.properties` from `getConfig()` — single source of truth,
  no hardcoding.
- **Native Playwright HTML report + trace viewer**: `playwright.config.ts` has the `html`
  reporter; CI uploads `playwright-report-{web,api}-<system>-<env>` artifacts
  (self-contained, embeds traces; `trace: retain-on-failure` on both projects). View with
  `pnpm --filter @spectra/web exec playwright show-report <dir>`.
- Failure classification → **Categories** (only populates when tests fail/break).

## Mobile report specifics

- Maestro emits JUnit:
  `--format junit --test-suite-name "Mobile (Android) - <name>" --output allure-results/mobile-results-<slug>.xml`
- **Case bodies are empty** — JUnit carries no steps. For rich mobile steps you'd need a
  custom Maestro→Allure converter (no off-the-shelf one exists) or paid Maestro Cloud.
- `mobile-tests.yml` is a **feature matrix**: suites `Login` (`--include-tags=login`) and
  `Products` (`--include-tags=smoke,products`), each a parallel job on its own emulator.
- **Allure groups suites by the `<testsuite name>` string across files** — same name =
  one combined suite, distinct names = separate suites. The `--output` **filenames must
  stay unique**, because `merge-multiple` overwrites same-named files.
- `takeScreenshot` images upload as `mobile-screenshots-<slug>` artifacts, **separate
  from Allure** — JUnit can't embed images.

## Cross-cutting (per report, in `report.yml`)

- History/trend seeded from each report's own Pages subpath (`/web-api/history/`,
  `/mobile/history/`).
- `executor.json` per report — build link plus ordered, labeled trend points.
- `concurrency: pages` serializes deploys.

## CI orchestration

`report.yml` ("E2E Suite + Reports") runs `web`, `api` and `mobile-tests.yml`
(all `workflow_call`-able) **in parallel**, then a `report` job builds **TWO** Allure
reports into **ONE** Pages site.

**Split download** — two dirs, each `merge-multiple`:
- `allure-results-webapi/` ← `allure-results-web-*` + `allure-results-api-*`
- `allure-results-mobile/` ← `allure-results-mobile-*`

**Per report:** history seed + `executor.json` + `environment.properties` →
`pnpm exec allure generate <dir> --clean -o site/<sub>` → landing `site/index.html` →
a single `upload-pages-artifact` (path: `site`) + `deploy-pages`.

`concurrency: pages` plus a "remove stale github-pages artifact" step (needs
`actions: write`) make re-runs safe.

**Triggers:** web/api keep `pull_request`; mobile is dispatch/call-only.
