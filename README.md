# Spectra

> Full-spectrum QA automation framework: **web, mobile, API and performance** testing in one
> TypeScript monorepo, with one set of standards for every project it tests.

Spectra is the test framework behind my own projects. Its first real app under test is
**[Lanternreach](https://lanternreach.alanckl.com)**, a pixel rumour game (Svelte + Pixi PWA,
wrapped for Android with Capacitor). Every night Spectra builds the game from its latest code,
runs the whole browser regression on two phone sizes plus an Android smoke test on an emulator,
and publishes the results.

| | |
| --- | --- |
| App under test | Lanternreach: web (2 phone sizes) and Android |
| Web regression | 34 feature files, 175 scenarios, **348 runs** a night (8 game modules) |
| Mobile | Maestro smoke flow on the debug APK, built on CI |
| Schedule | Nightly at **9 pm Malaysia time** (13:00 UTC), plus "Run workflow" by hand |
| Reports | GitHub Pages: a dashboard of every project, and Allure reports per project (`/lanternreach/web/`, `/lanternreach/mobile/`) |
| Cost | $0: free GitHub Actions on a public repo, all tools open source |

## Test layers

| Layer | Tool | Style | Tests today |
| --- | --- | --- | --- |
| Web E2E | [Playwright](https://playwright.dev) + [playwright-bdd](https://github.com/vitalets/playwright-bdd) | Gherkin `.feature` | Lanternreach (nightly) |
| Mobile | [Maestro](https://maestro.mobile.dev) | YAML flows | Lanternreach Android (nightly) |
| API | Playwright `APIRequestContext` | Gherkin `.feature` | JSONPlaceholder demo (pull requests, by hand) |
| Performance | [k6](https://k6.io) | TS scenarios (load/stress/breakpoint/soak) | local mock demo (by hand) |

## Standards every project follows

- **Three tiers.** `common/` holds steps and helpers that make sense for any app; each project
  keeps its own steps, pages and fixtures under `projects/<name>/`. Code moves to `common/` only
  when a second project needs it.
- **One selector standard.** Every element a test touches carries `data-testid="{type}-{name}"`
  (`button-begin`, `text-grade`, `row-hop-3`). Page objects build locators through typed
  helpers, so a prefix outside the standard cannot be written. XPath is allowed, but it always
  starts from a test id and takes at most one step from it.
- **Professional Gherkin, enforced.** Every feature has a user story; every scenario runs
  Given → When → Then with exactly one When block (deliberate end-to-end stories tagged `@journey`
  may chain When → Then pairs); steps describe behaviour, never clicks or selectors. A linter
  checks every feature file on each run of `pnpm test:framework`.
- **Features by module.** Lanternreach's features are grouped by game module: `onboarding/`,
  `save/`, `day/`, `night/`, `endings/`, `journal/`, `town/`, `quality/`.

The full rules are in the [playbook](.claude/skills/spectra/SKILL.md) and the
[architecture guide](docs/ARCHITECTURE.md).

```gherkin
@lanternreach @save @regression
Feature: Save and resume
  As a player
  I want my game saved after every whisper and every night
  So that closing the app never loses my progress

  Scenario: Whispering saves the game
    Given I have started a new game
    When I play day 1 up to its night
    Then the save matches the engine after day 1's whisper
```

## Prerequisites

- **Node.js** 24 and **pnpm** 11 (`npm install -g pnpm`)
- **Java** 8+ (Allure report generation)
- **Maestro CLI** and an Android emulator (mobile only)
- **k6** or Docker (performance only)
- A Lanternreach checkout next to this repo (`../lanternreach`), or `LANTERNREACH_DIR` pointing
  at one. The game's repo is private; CI checks it out with a read-only token.

## Quick start

```bash
pnpm install
pnpm --filter @spectra/web exec playwright install chromium

pnpm test:framework          # spectra's own checks + the Gherkin linter (no browser)
pnpm test:lanternreach       # Lanternreach web regression, 390 and 360 phone sizes
pnpm parity:lanternreach     # every old game test still has its scenario (119/119)
pnpm test:mobile             # Lanternreach Android smoke (emulator running, APK installed)
pnpm test:api                # API demo
pnpm test:performance        # k6 smoke demo
pnpm report                  # build + open a local Allure report
```

`test:lanternreach` builds nothing itself: run `npm ci && npm run build` in the game first, and
Playwright starts its `npm run preview` server.

## Targeting a system / environment

`SYSTEM` and `ENV` pick the target (see [packages/shared/src/config](packages/shared/src/config)):

| Variable | Values | Default |
| --- | --- | --- |
| `SYSTEM` | `lanternreach`, `system-a` (API + performance demos) | `system-a` |
| `ENV` | `dev`, `staging`, `prod` | `dev` |
| `LANTERNREACH_DIR` | path to a Lanternreach checkout | `../lanternreach` |

Lanternreach's `dev`/`staging` test the local preview build; `prod` points the browser at the live
site. Every env still needs a checkout (expected values come from the game's engine), so for
`prod` check out the commit that is deployed.

## Repository layout

```
packages/
  shared/          config (systems + environments), data factories, types
  web/
    common/        tier 1: steps, base page, selector standard, Gherkin linter, layout audit
    framework/     spectra's own tests (selector helpers, Gherkin linter)
    projects/
      lanternreach/  tier 2: features by module, steps, pages, fixtures, game.ts, MAPPING.md
      demo-api/      the JSONPlaceholder example, same shape
  mobile/          Maestro flows per project (flows/lanternreach/) + shared subflows
  performance/     k6 scenarios + docker-compose for Grafana/InfluxDB
.github/workflows/
  lanternreach-regression.yml   nightly: 4 web shards + Android → one Pages report
  api-tests.yml                 API demo, on pull requests and by hand
  performance-tests.yml         k6 demo, by hand
```

## License

MIT, see [`LICENSE`](LICENSE).
