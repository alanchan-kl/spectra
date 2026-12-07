---
name: spectra
description: Playbook for the "spectra" QA automation framework — a TypeScript pnpm monorepo (the `spectra` folder of the workspace) covering web E2E + API (Playwright + playwright-bdd / Gherkin), mobile (Maestro, iOS+Android), and performance (k6), with Allure + Grafana reporting. Use whenever working in the spectra project: running tests, adding test cases, driving the local Android/Maestro emulator setup, the unified Allure report, or troubleshooting env/PATH issues. Loads full project context so it need not be re-derived.
---

# Spectra — QA Automation Framework Playbook

Unified test framework. **Everything in the stack is free/open source.** Project root:
the `spectra` folder (open THIS folder as the VS Code workspace root,
and run `pnpm` from inside it).

## Stack & layers

| Layer | Tool | Package | Style |
|---|---|---|---|
| Web E2E | Playwright + `playwright-bdd` (>=9) | `@spectra/web` | Gherkin `.feature` |
| API | Playwright `APIRequestContext` (same runner) | `@spectra/web` | Gherkin `.feature` |
| Mobile (iOS+Android) | Maestro (system CLI) | `@spectra/mobile` | YAML flows |
| Performance | k6 v2 (Docker `grafana/k6`; or system CLI) | `@spectra/performance` | TS scenarios |
| Shared config/data | TS | `@spectra/shared` | — |
| Functional reporting | **TWO Allure reports** on one Pages site: Web+API at `/web-api/`, Mobile at `/mobile/`, landing at `/` | — | — |
| Perf reporting | self-hosted Grafana + InfluxDB (docker-compose) | — | — |

Monorepo: pnpm workspaces + Turborepo. CI: GitHub Actions (`.github/workflows/`).
Plan: kept outside the repo, in the local Claude plans folder (`im-a-software-qa-shimmering-pebble.md`).

## Repo layout
```
packages/
  shared/      src/config/{systems,environments}, src/data (Faker), src/types, src/helpers; barrel src/index.ts
  web/         features/{web,api}/*.feature, step-definitions/{web,api}/*.steps.ts, pages/*.page.ts, fixtures/test.ts, playwright.config.ts
  mobile/      flows/*.yaml (smoke,login,products), subflows/{launch,login,open-catalog}.yaml, apps/ (gitignored), config.yaml; takeScreenshot → screenshots/<flow>/<name>.png
  performance/ src/scenarios/{smoke,load,stress,breakpoint,soak}.ts, src/{lib/journey,config}.ts, thresholds.ts, docker-compose.yml (influxdb+grafana+mockapi+k6), mock/default.conf, grafana/provisioning/{datasources,dashboards}
```

## Running tests (from repo root)
```bash
pnpm install                                   # first time
pnpm --filter @spectra/web exec playwright install chromium   # first time (browsers)

pnpm test:api                                  # API Gherkin (no browser) — fast
pnpm test:web                                  # web Gherkin (headless Chromium)
pnpm test:mobile                               # Maestro flows (needs emulator running)
pnpm test:performance                          # k6 smoke (native k6) — or Docker: docker:smoke
pnpm report                                    # build + open unified Allure report
```
Web/API run `bddgen && playwright test` — `bddgen` regenerates `.features-gen/`
(auto, gitignored, NEVER edit by hand).

## Multi-system / environment (env vars)
- `SYSTEM` = `system-a` (default, wired to public demos) | `system-b` (placeholder).
  Defined in `packages/shared/src/config/systems/`.
- `ENV` = `dev` (default) | `staging` | `prod`.
- `PLATFORM` = `android` (default) | `ios` (resolves mobile appId).
- `TEST_USERNAME` / `TEST_PASSWORD` (default to saucedemo `standard_user` / `secret_sauce`).
- Example: `SYSTEM=system-b ENV=staging pnpm test:web`.
- `getConfig()` from `@spectra/shared` merges system+env+creds. system-a demos:
  web=saucedemo.com, api=jsonplaceholder.typicode.com.

## Adding a test

**Web/API (Gherkin) — touch 2–3 files, never `.features-gen`:**
1. Add a `Scenario` to a `features/.../*.feature` file (reuse existing step lines where possible).
2. For any new step line, add a `Given/When/Then('text {string}', async ({ fixtures }, arg) => {...})`
   in `step-definitions/.../*.steps.ts`. Steps import `Given/When/Then` from `../../fixtures/test`.
3. Put selectors in a page object under `pages/` (extend `BasePage`); never inline selectors in steps.
4. `pnpm test:web` (or `test:api`).

**Mobile (Maestro):** drop a new `flows/<name>.yaml`; what you write is what runs (no
codegen). See [`references/mobile-maestro.md`](references/mobile-maestro.md).

## Local environment (Windows) — PROVISIONED & VERIFIED (2026-06-12)
pnpm v11.6.0 (`npm i -g pnpm`) · Docker Desktop engine 29.5.3 (perf stack + containerized
k6) · Maestro 2.6.0 + Android SDK + AVD `spectra_pixel` (see the mobile reference).

## Gotchas (hit these before)
- **`ERR_PNPM_NO_PKG_MANIFEST`** — you ran pnpm from the parent `Workspace` folder. Run it
  from inside `spectra/`.
- **Stale PATH** — tools installed mid-session aren't seen by already-open terminals or
  VS Code. Restart VS Code (user PATH persists) or `set` env in the session. Docker sits on
  the **Machine** PATH and needs a full quit & reopen (see the performance reference).
- **`configLoader.js MODULE_NOT_FOUND`** — playwright-bdd must be **>=9** for Playwright
  1.60; older versions reached removed internals.
- **`.features-gen/`** is auto-generated & gitignored — don't edit or commit.
- **VS Code "Undefined step"** is cosmetic (extension config in `.vscode/settings.json`,
  extension `CucumberOpen.cucumber-official`), not a test failure. Tests are the truth.

## Deeper reference (read on demand)
- [`references/ci-reporting.md`](references/ci-reporting.md) — Allure output, the two-report Pages site, `.github/workflows/`
- [`references/performance-k6.md`](references/performance-k6.md) — k6 scenarios, Docker, InfluxDB, Grafana
- [`references/mobile-maestro.md`](references/mobile-maestro.md) — emulator, selectors, writing flows, mobile CI

## Verified green
API 2/2, Web 2/2 (+ an optional `@demo-fail` scenario, commented out in `login.feature`).
Mobile = feature suites `Login` + `Products`; `login-invalid` deleted. Reporting split
into two Allure reports on one Pages site. k6 verified running via Docker (2026-06-12).
