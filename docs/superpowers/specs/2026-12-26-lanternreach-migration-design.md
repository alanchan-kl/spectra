# Spectra tests Lanternreach for real

Status: approved by the owner 2026-12-26
Test map: https://claude.ai/artifact/QZWs1kSKZq1BHwgJTosSQf

## Why

The owner wants **spectra to be the main testing framework for all their projects**, and the
**safety net for Lanternreach**. Lanternreach becomes spectra's first real app under test, replacing
the demo targets for the layers it can exercise, which also makes spectra a stronger portfolio
piece. In the owner's words: Lanternreach "is only capable for web and mobile test, then we just
remove this 2 part, the rest we keep the demo scripts".

The owner does not want pull requests detected: spectra runs Lanternreach as a **scheduled
regression**, sized to the free GitHub account.

How Lanternreach is tested today (repo `alanchan-kl/lanternreach`, private):

- **Unit tests (307, Vitest).** Run on every push to master: Cloudflare Workers Builds runs
  `npm run gate` before it deploys, and a failure stops the deploy. Unchanged by this work.
- **Browser tests (13 files, 119 tests × 2 phone sizes = 238 runs: 236 passed, 2 skipped).**
  Playwright, in Lanternreach's GitHub CI on pull requests (~16 min) or by hand.
- **Android smoke flow (1 Maestro flow).** By hand on the emulator; last passed on v1.

Spectra (`alanchan-kl/spectra`, public): pnpm + Turborepo, Playwright 1.60 + playwright-bdd 9 in
`packages/web`, Maestro in `packages/mobile`, k6 in `packages/performance`, Allure reports on GitHub
Pages, `SYSTEM` / `ENV` config in `packages/shared`.

## Goals

1. **Every Lanternreach browser test becomes a spectra scenario**: nothing checked today is lost,
   and the same runs pass.
2. **The Android app is tested by spectra's mobile layer**: the smoke flow moves to
   `packages/mobile`; spectra builds the debug APK on CI and runs it on its emulator.
3. **A nightly regression** tests Lanternreach master (what is live) on web and mobile, in parallel,
   and publishes one report on the Pages site.
4. **A structure that scales to more projects**: clear rules for which steps, page objects and
   helpers are shared by every project and which belong to one project (see "How scripts are
   organised").
5. **Demo clean-up**: the web demo (saucedemo) and mobile demo (Sauce Labs app) are removed; the API
   demo (jsonplaceholder) and the k6 performance demo stay as examples, run by hand.
6. **Lanternreach drops its own browser tests** once spectra has proved it catches the same things.

## Non-goals

- Pull-request checks or a merge gate (the owner chose a schedule instead). Unit tests still guard
  every deploy through Cloudflare.
- Moving the unit tests.
- New API or performance tests for Lanternreach (it has no backend; a load test would only hammer
  the live site).

## Anti-goals

- Losing coverage in the move: a test with no scenario, or a scenario that passes without checking
  what the old test checked.
- A secret printed in spectra's public logs.
- Gherkin that reads like code ("When I click data-testid button-begin"). Scenarios read like a
  player's story; selectors live in page objects.
- Project words in shared code (a common step that mentions Wren or a whisper).
- A raw testid string in a page object, a prefix outside the prism standard, or an XPath with more
  than one hop after its testid anchor.

## Approaches considered

- **A. Spectra fetches the game (chosen by the owner).** Spectra checks out Lanternreach with a
  read-only token, builds it, runs the production preview locally and tests it. Steps keep importing
  the game's engine for exact expected values, as today's tests do. Free minutes, full strength.
- **B. Black-box against the live site.** No game code; every expected value written into scenarios
  by hand and redone on each balance change. Rejected: weaker and brittle.
- **C. Make spectra private.** Uses the 2,000 free private minutes. Rejected: no gain; spectra is a
  public portfolio piece and the live game's JavaScript exposes its content anyway.

## The schedule (fits the free account)

Spectra is public, so GitHub-hosted standard runners cost no minutes and a free account may run up
to 20 jobs at once (verify on GitHub's billing page). Limits that still apply are time and storage:

| Workflow | When | Jobs | Time to result |
|---|---|---|---|
| `lanternreach-regression.yml` | Nightly 13:00 UTC (9 pm in Kuala Lumpur, so the owner sees failures the same evening), and by hand | web: 4 shards × 2 workers; mobile: 1 emulator job; report: 1 | ~8 min web, ~15 min mobile |
| `api-tests.yml` (demo) | By hand only | 1 | ~1 min |
| `performance-tests.yml` (demo) | By hand only (nightly schedule removed) | 1 | as today |
| spectra's own pull-request checks | On pull requests to spectra | as today, minus the removed web demo | as today |

- Artifacts kept 14 days; the Pages site always shows the latest nightly run.
- **GitHub turns off schedules in a public repo after 60 days with no commits.** The nightly run is
  the safety net, so the workflow keeps itself alive with a keep-alive step (my call).
- A failed nightly run shows red in the Actions tab and the report; GitHub emails the owner about
  failed scheduled runs by default.

## How scripts are organised (shared vs per project)

Three tiers. Code starts in a project and moves to **common** only when a second project needs it
(the rule of two), so shared code never guesses.

```
packages/
  shared/                       # config & data for every layer (exists today)
    src/config/systems/
      lanternreach.ts           # web URL (local preview / live), mobile appId, layers: web+mobile
      system-a.ts               # demo: API + performance only
  web/
    common/                     # TIER 1: any web app, no project words
      steps/                    #   "I open the app", "I reload the page", "I go offline",
                                #   "the screen fits without sideways scroll", "every button is
                                #   at least 44px", "I prefer reduced motion"
      fixtures/base.ts          #   base test: page-error guard, Allure labels, storage helper
      pages/base.page.ts        #   BasePage: goto, testid(), waitForReady
      support/                  #   layout audit, viewport sizes, network, storage seeding
    projects/
      lanternreach/             # TIER 2: one project
        features/*.feature      #   13 features, mirroring today's spec files
        steps/*.steps.ts        #   domain steps: "I whisper {card} to {person}", "the night log…"
        pages/*.page.ts         #   title, day, night, ending, journal, notebook, menu (extend BasePage)
        fixtures.ts             #   extends common base: pinned seed, fresh path, game kit
        game.ts                 #   the ONLY file that imports the game's code (@lanternreach/*)
        bdd.config.ts           #   features + common/steps + this project's steps
      demo-api/                 # the jsonplaceholder example, same shape
    playwright.config.ts        # builds Playwright projects from the system registry
  mobile/
    flows/lanternreach/smoke.yaml
    subflows/common/            # e.g. launch with clear state
    subflows/lanternreach/      # e.g. begin the day
```

The rules (they go into the spectra playbook):

1. **A step's wording decides its tier.** If the sentence makes sense for any app ("I reload the
   page"), it is common. If it needs a project word ("whisper", "Journal"), it belongs to that
   project.
2. **Selectors live only in page objects.** Steps call page-object methods; common steps call
   `BasePage` or common support only.
3. **Each project sees common steps plus its own, never another project's.** Its BDD config lists
   `common/steps/**` and `projects/<name>/steps/**`, so two projects can each have a "the Journal
   opens" step without clashing.
4. **A project's fixtures extend the common base test**; common steps are written against the base
   test so they work inside every project (verified with playwright-bdd 9 in the plan's first task).
5. **Only `game.ts` touches the game's source.** If the game's code moves, one file changes.
6. **Promote, don't pre-share.** A helper written in a project moves to `common/` when a second
   project needs the same thing, with its project words removed.
7. **Adding a project** = a system file in `shared`, a folder under `web/projects/` (and
   `mobile/flows/`), and one line in the system registry. Nothing in `common/` changes.

## One identifier standard for every project

The owner wants one way to name the things tests look for, so that neither a new project nor
maintenance repeats the work. The standard already exists in prism as the `test-selectors` skill
(`data-testid="{type}-{name}"`, prefix fixed per element type; `feature-builder` adds ids while
building, `qe-strategist` while testing). Lanternreach follows it. Three gaps are closed here:

1. **Prefixes the game needed that the table lacks.** Lanternreach uses `text-` (15: dynamic text
   a test reads), `item-` (8), `panel-` (3), `list-` (2), `chip-` (2) and `group-` (1). They are
   added to prism's table with one-line meanings, so the next project uses them instead of
   inventing its own:
   `text-` dynamic text a test reads · `list-` a list container · `item-` an entry in a list that is
   not a table row · `panel-` a tab panel · `group-` a labelled group of items · `chip-` a small
   tag or badge on an element.
2. **Mobile.** The skill covers web only. Added: native Android uses `resource-id` / Compose
   `testTag`, iOS `accessibilityIdentifier`, React Native `testID`, all with the same
   `{type}-{name}` value; inside a WebView (Capacitor, like Lanternreach) Maestro cannot see
   `data-testid`, so a mobile flow matches the visible label or `aria-label`, and an element a
   flow needs gets a stable `aria-label`.
3. **The test side in spectra.** `BasePage` (common tier) gets typed helpers built from the same
   table, e.g. `this.button('begin')`, `this.text('journal-best')`, `this.row('badge', id)`, all
   resolving to `getByTestId('{type}-{name}')`. The type list is a TypeScript union generated from
   the prism table, so a page object cannot use a prefix that is not in the standard. Page objects
   never write raw testid strings.

4. **XPath, kept short (the owner's preference, with a hard limit).** Page objects may use XPath,
   but every XPath **starts from a testid** and adds **at most one hop** after it: one axis step or
   one attribute/text filter, e.g.
   `//*[@data-testid='list-ending-check']//li[@data-ok='false']` or
   `//*[@data-testid='label-doubt']/ancestor::section`. No positions (`[2]`, `/div/div`), no class
   or style attributes, text only when the text is what the test checks. **Needing a second hop
   means the app is missing an id: add the testid to the app** (as prism already tells
   `qe-strategist` to do) instead of lengthening the path. `BasePage.xpath(type, name, hop?)` builds
   these, so the anchor always comes from the standard.
5. **Common steps never hold locators.** A common step takes a meaning, not a selector ("the screen
   fits", "the {string} button is visible"); it asks the page object or the standard helper for the
   element. Locators can change in one page object without any step changing, which keeps common
   steps stable across projects.
6. **Maestro (no XPath).** Native apps: `id:` with the same `{type}-{name}` value. WebView apps
   (Lanternreach): `text:` on visible text or a stable `aria-label` that the app gives every element
   a flow taps. Relative selectors (`below`, `childOf`, `rightOf`) play XPath's role, with the same
   one-hop limit and always from an id or label; avoid `index:`.

**Where each part lives** (the owner asked whether this belongs in prism):

| Part | Home | Why |
|---|---|---|
| The naming standard (what ids look like, who adds them, web and mobile) | **prism** `test-selectors` skill | It is a rule for every project's app code and tests, and prism is what loads in every project |
| How spectra uses it (BasePage helpers, tier rules, adding a project) | **spectra** playbook and `common/` code | It is how this framework works; prism links to it as the test-side reference |
| Per-project ids in use (e.g. Lanternreach's list) | each project's playbook `testids.md` | Already the pattern in Lanternreach |

Changing prism is a small, separate change in the prism repo (skill text plus a version bump); it
ships with this work so both sides agree from the start.

## How it works

### Getting the game

- A fine-grained token `LANTERNREACH_TOKEN` (secret in spectra) for the Lanternreach repo only,
  Contents: read. Never echoed.
- The nightly job checks out Lanternreach master to `.targets/lanternreach`; locally,
  `LANTERNREACH_DIR` defaults to the sibling `../lanternreach`.
- `game.ts` resolves the path alias `@lanternreach/*` to `${LANTERNREACH_DIR}/src/*`, so steps get
  the engine, `EPILOGUES`, `badgesFor` and `explainEnding` as today's tests do.
- Isolation: the Lanternreach project has its own `tsconfig` left out of spectra's default
  `tsc -b`, and its Playwright projects exist only when `SYSTEM=lanternreach`, so spectra's own
  checks never need the private repo.
- Spectra's logs and reports are public: they show Lanternreach's build output, test names and
  failure screenshots. Accepted by the owner (public portfolio; the live game exposes its content).

### Web

- Playwright projects `lanternreach-390` (390×844, touch) and `lanternreach-360` (360×640, touch),
  a `webServer` running the checked-out game's `npm run preview`, 2 workers, 1 retry on CI.
- Spectra moves to Playwright 1.66 (the game's version); playwright-bdd stays ≥9. Jobs that build
  the game use Node 24.
- Each of the 119 tests maps to one scenario or one Scenario Outline row; the plan carries the
  mapping table. Loops over every screen or townsperson stay one scenario with a looping step.
- Tags: `@lanternreach` plus `@layout`, `@offline`, `@slow`, `@visual`. Screenshots that `props`
  and `events-visual` save are attached to Allure, as now.

### Mobile

- `smoke.yaml` moves to `packages/mobile/flows/lanternreach/`; appId `app.lanternreach.game` comes
  from the `lanternreach` system.
- The job builds the APK (JDK 21: `npm ci && npm run build && npx cap sync android &&
  ./gradlew assembleDebug`) and runs it with the existing emulator pattern (KVM,
  android-emulator-runner, Maestro JUnit into Allure). The flow is re-verified on v1.3.

### Reports

- The nightly run merges the 4 web shards into one Allure report and publishes web and mobile on
  the Pages site, replacing the demo reports there. The API demo builds its report only when run by
  hand.

### Demo clean-up

- Removed: `features/web/login.feature`, its steps and pages (login, inventory), the web part of
  `system-a`, the Sauce Labs mobile flows and subflows and their APK download, the nightly
  schedules of the demo workflows.
- Kept, by hand: `features/api/*` (moved under `projects/demo-api/`), `packages/performance`.
- README, playbook, `docs/ARCHITECTURE.md`, `docs/spectra-showcase.html` and `site/` present
  Lanternreach as the app under test.

### In Lanternreach

- After parity: remove `e2e/`, `playwright.config.ts`, the Playwright dependency and script,
  `maestro/`, and the browser job in `ci.yml` (it keeps `npm run gate` on pull requests, my call:
  cheap). Its playbook points to spectra for browser and mobile tests.

## Parity before Lanternreach deletes anything

- The spectra suite, run locally against the same Lanternreach commit, passes the same runs
  (236 passed, 2 skipped, or the mapped equivalent).
- A deliberately broken checkout (for example one epilogue changed) turns it red in the same places
  as the old suite.
- One nightly run on CI is green, with web and mobile in the Pages report.

## Left to the builder

- Scenario wording, within "reads like a player's story".
- Page object boundaries and fixture names.
- How shard results are merged.
- Exact feature split where one of today's files is large (layout has 21 tests).
