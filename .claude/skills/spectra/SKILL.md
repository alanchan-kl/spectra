---
name: spectra
description: Playbook for the "spectra" QA automation framework — a TypeScript pnpm monorepo (the `spectra` folder of the workspace) covering web E2E + API (Playwright + playwright-bdd / Gherkin), mobile (Maestro), and performance (k6), with Allure + Grafana reporting. Its real app under test is Lanternreach (web + Android, nightly regression). Use whenever working in the spectra project: running or adding tests, adding a project, the selector and Gherkin standards, the nightly CI and Pages report, the local Android/Maestro setup, or troubleshooting env/PATH issues.
---

# Spectra — QA Automation Framework Playbook

The main test framework for all of the owner's projects. Everything in the stack is free/open
source. Run `pnpm` from inside the `spectra` folder (open THIS folder as the VS Code root).

## Stack & layers

| Layer | Tool | Where | Tests |
|---|---|---|---|
| Web E2E | Playwright 1.66 + playwright-bdd 10 | `packages/web/projects/<name>/` | Lanternreach, nightly |
| API | Playwright `APIRequestContext` | `packages/web/projects/demo-api/` | JSONPlaceholder demo, PRs + by hand |
| Mobile | Maestro (system CLI) | `packages/mobile/flows/<name>/` | Lanternreach Android, nightly |
| Performance | k6 v2 (Docker or CLI) | `packages/performance/` | mock demo, by hand |
| Config/data | TS, `@spectra/shared` | `packages/shared/` | `SYSTEM` × `ENV` |
| Reports | Allure on Pages per project (`/<project>/web/`, `/mobile/`) + a dashboard at `/`; Grafana for k6 | | |

pnpm 11 workspaces + Turborepo, Node 24. CI is GitHub Actions; this repo is public, the
Lanternreach repo is private (CI reads it with the `LANTERNREACH_TOKEN` secret, never echoed).

## Running tests (from repo root)
```bash
pnpm test:framework          # spectra's own checks + Gherkin linter over every feature (fast)
pnpm test:lanternreach       # SYSTEM=lanternreach bddgen + both phone sizes (~12 min, 4 workers)
pnpm parity:lanternreach     # MAPPING.md vs the game's old tests: 119/119 mapped, +N new
pnpm test:mobile             # Maestro, Lanternreach flows (emulator up, APK installed)
pnpm test:api | test:performance | report
```
Lanternreach needs a built game: `LANTERNREACH_DIR` (default `../lanternreach`) with
`npm ci && npm run build` done; Playwright runs its `npm run preview`. One scenario:
`pnpm --filter @spectra/web exec playwright test --project=lanternreach-390 -g "<name>"`
after `SYSTEM=lanternreach` bddgen. `.features-gen/` is generated — never edit it.

## Tiers and the selector standard

1. **A step's wording decides its tier.** Makes sense for any app ("I reload the page") →
   `web/common/steps/`. Needs a project word ("whisper", "Journal") → `projects/<name>/steps/`.
2. **Selectors live only in page objects.** Steps call page-object methods; common steps call
   `BasePage` or common support only, and never hold a locator.
3. **A project sees common steps plus its own, never another project's** (its `bdd.config.ts`
   lists `common/steps/**` and its own steps).
4. **A project's fixtures extend the common base test** (`common/fixtures/base.ts`).
5. **Only `game.ts` touches the app's source** (Lanternreach engine values for expectations).
6. **Promote, don't pre-share.** A helper moves to `common/` when a second project needs it.
7. **Adding a project** = a system file in `shared`, a folder under `web/projects/` (and
   `mobile/flows/`), one line in the system registry. Nothing in `common/` changes.

Selectors: `data-testid="{type}-{name}"` (prism `test-selectors` 0.14), built only via
`BasePage` helpers (`button()`, `text()`, `row()`, `byId()`, `all()`, `xpath()`); XPath starts
from a testid with at most one hop — a second hop means the app needs a new testid. Maestro in a
WebView app matches visible text or `aria-label`. Details:
[`references/writing-tests.md`](references/writing-tests.md).

## Gherkin standard (linted by `pnpm test:framework`)
Feature has a tag + "As a / I want / So that"; steps run Given → When → Then; exactly one When
block, at least one Then (a scenario or feature tagged `@journey` may chain When → Then pairs:
Givens first, every When followed by a Then, never a one-When journey); And/But never start a scenario; Background holds Givens only; no
implementation words (click, testid, CSS, XPath); scenario names unique, capitalised, no full stop.

## Adding a test
1. Pick the module folder (`features/<module>/`). Look up existing sentences in the project's
   `STEPS.md` (every sentence, where it's defined, how often it's used) and reuse them first.
2. New sentence → the steps file for its **subject**, beside the page object it talks about
   (`steps/night.steps.ts` ↔ `pages/night.page.ts`; Lanternreach also has setup, run, talk, town,
   props, guided, quality), or `common/steps/` if any app could say it. Steps are shared across
   modules, so they are grouped by subject, not by feature. Then `pnpm steps:catalogue`.
3. New element → a named getter or method on a page object (`pages/*.page.ts`, extends
   `BasePage`); steps never pass test ids or call `byId`/`button(...)` themselves. Browser-wide
   facts (fonts, service worker, overflow) go through `support/browser.ts`. If the app lacks a
   testid, add it to the app.
4. Lanternreach: every scenario needs a `MAPPING.md` row — a migrated old test's row, or a `(new)`
   row in "Added in spectra" (parity checks it exists, not counted in 119/119).
5. `pnpm test:framework` (Gherkin rules, selector rules, catalogue up to date) then the project
   suite. Formatting: `npx prettier --write` (`.prettierrc`: single quotes, 100 columns).

## Gotchas (hit these before)
- **`ERR_PNPM_NO_PKG_MANIFEST`** — pnpm run from the parent `Workspace` folder.
- **More than 4 Lanternreach workers** starve the machine (software WebGL): timeouts that are not
  real failures. Limits: 60 s per test, 10 s expect, 4 workers local / 2 CI, 1 retry on CI.
- **Town first draw** can take long under load — wait via `DayPage.waitForTown()` (60 s).
- **Cucumber `(s)`** is optional text: `day(s)` matches "day"/"days", not a literal "(s)".
- **Never link `node_modules` into a temp worktree** — removing it followed pnpm links and
  deleted this repo's package files once.
- **VS Code "Undefined step"** is cosmetic; the test run is the truth.

## Deeper reference (read on demand)
- [`references/writing-tests.md`](references/writing-tests.md) — tiers, selector standard, Gherkin rules, Lanternreach layout
- [`references/ci-reporting.md`](references/ci-reporting.md) — nightly workflow, shards, Pages reports, keepalive
- [`references/mobile-maestro.md`](references/mobile-maestro.md) — emulator, WebView selectors, APK build, mobile CI
- [`references/performance-k6.md`](references/performance-k6.md) — k6 scenarios, Docker, InfluxDB, Grafana
- `docs/ARCHITECTURE.md` — beginner-friendly map of how the repo is wired
