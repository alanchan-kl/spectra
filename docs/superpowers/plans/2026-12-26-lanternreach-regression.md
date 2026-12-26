# Spectra tests Lanternreach — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Lanternreach's 119 browser tests and its Android smoke flow run in spectra as a nightly
regression. Spectra is reorganised into a common tier and per-project tiers, with one
identifier standard.

**Architecture:**
- `packages/web` gets a `common/` tier: a typed selector standard, BasePage helpers, base fixtures
  and steps written with no project words.
- It also gets `projects/<name>/` tiers, each with its own playwright-bdd config and Playwright
  projects, built from the system registry.
- The Lanternreach project reads the game's code through one file (`game.ts`) from a checkout
  given by `LANTERNREACH_DIR`.
- One scheduled workflow builds the game, runs the web suite in 4 shards plus a mobile emulator
  job, and publishes one report.

**Tech Stack:**
- pnpm + Turborepo
- Playwright 1.66 + playwright-bdd ≥9 (Gherkin)
- Maestro
- Allure
- GitHub Actions (public repo)
- Lanternreach: Svelte 5 / Vite / Capacitor

**Spec:** `docs/superpowers/specs/2026-12-26-lanternreach-migration-design.md` (approved 2026-12-26)

**Repos touched:**
- `spectra`: branch `feat/lanternreach-regression`.
- `prism`: Task 1, its own branch.
- `lanternreach`: Task 1b (selector gaps, before porting) and Task 13 (clean-up, after parity),
  each on its own branch.

## Global Constraints

- Test ids follow `{type}-{name}`. Page objects never hold a raw testid string; they use the
  `common/` helpers.
- An XPath starts from a testid anchor and adds **at most one hop**: one axis step **or** one
  filter. It has no positions, no class or style attributes, and no text unless the text is what
  the test checks.
- Common steps and common code contain no project words. Each project's BDD config sees
  `common/steps/**` plus only its own steps.
- Only `packages/web/projects/lanternreach/game.ts` imports the game's source (`@lanternreach/*`).
  The Lanternreach tsconfig is left out of the default `tsc -b`.
- Lanternreach Playwright projects exist only when `SYSTEM=lanternreach`. Spectra's default
  checks (typecheck, API demo) never need the private repo.
- Nightly schedule: `cron: "0 13 * * *"` (9 pm in Kuala Lumpur), plus `workflow_dispatch`.
- Web suite: projects `lanternreach-390` (390×844, `hasTouch`) and `lanternreach-360` (360×640,
  `hasTouch`). Settings: Desktop Chrome base, 2 workers, timeout 60 s, expect timeout 10 s,
  1 retry on CI, `trace: 'retain-on-failure'`. The webServer runs the checkout's `npm run preview`
  on port 4173.
- Node 24 for jobs that build the game; Node 22 elsewhere. JDK 21 for the APK.
- Secret `LANTERNREACH_TOKEN`: fine-grained, Lanternreach repo only, Contents: read. It is never
  echoed.
- Artifacts are kept 14 days. A keep-alive step stops GitHub disabling the schedule after 60 idle
  days.
- Removed: the saucedemo web demo and the Sauce Labs mobile demo. Kept, run by hand: the API demo
  and the k6 demo. The nightly schedules of the demo workflows are removed.
- Parity target: today's suite gives 236 runs, 236 passed and 2 skipped (the props screenshots run
  at 390 only).

## Gherkin writing standard (owner request, 2026-12-26)

Every `.feature` file in every project follows these rules. `common/support/gherkin-style.ts`
enforces them, and the `framework` project runs it over all feature files, so a file that breaks a
rule fails `pnpm test:framework`:

1. **A Feature has a tag and a user story:** `As a … / I want … / So that …`.
2. **Given → When → Then, in that order.**
   - **Given** sets the context: state, data, where the user is. It is written as a fact
     ("Given a saved game on day 2"), not a series of clicks.
   - **When** is the one behaviour under test: the user's action or the event.
   - **Then** is the observable outcome. Assertions go here only.
   - **And** and **But** continue the keyword above them and never start a scenario.
   - No Given after When, and no When after Then.
3. **One behaviour per scenario:** exactly one When block (extra actions of the same behaviour join
   it with And) and at least one Then. Given is optional when there is no context (an API call).
4. **Background** holds shared Given steps only.
5. **Declarative, not imperative:** steps describe behaviour in the product's language, with no
   "click", test ids, XPath, CSS or locator words. The how lives in page objects and steps.
6. **Scenario names** are unique in their feature, start with a capital, describe the behaviour
   ("Reloading keeps the day") and do not end with a full stop.
7. Data variants use **Scenario Outline** + **Examples**, not copied scenarios. **Rule:** groups the
   scenarios of one business rule when a feature has several.
8. First person ("I") for the player, present tense, at most about 8 steps per scenario. A longer
   scenario is testing more than one behaviour, or needs a Given that sums up its setup.

## Test organisation: by game module (owner request, 2026-12-26)

With 236 runs, the files are grouped by **what part of the game they test**, not by the old spec
files (which mixed modules: `day.spec` held events, hints and the notebook, and `full-run` held
endings and the Journal). Each folder is a module, and each `.feature` file is one capability in it:

```
projects/lanternreach/features/
  onboarding/        begin.feature, first-time.feature, guided-path.feature
  day/               morning-events.feature, talk-and-hints.feature, notebook.feature, whisper.feature
  night/             night-log.feature, meters.feature
  endings/           endings.feature, grade-and-checklist.feature, epilogues-and-badges.feature
  journal/           journal.feature
  save/              save-and-resume.feature, bad-saves.feature
  town/              town-scenes.feature, props-and-wish.feature, stroll-and-patrol.feature
  quality/           layout-390.feature, layout-360.feature (or one layout.feature with outlines),
                     reduced-motion.feature, offline-and-install.feature, sound.feature
```

- **steps/ and pages/ mirror the modules** (`steps/day.steps.ts`, `pages/day.page.ts`), so the file
  for a failing step is found by the module name.
- **Tags in two dimensions** on every feature:
  - the module: `@onboarding @day @night @endings @journal @save @town @quality`;
  - the kind: `@smoke` (a handful of scenarios, a few minutes), `@regression` (everything),
    `@layout`, `@a11y`, `@visual`, `@slow`.
  
  So `--grep @day` runs one module, and `--grep @smoke` runs a quick check.
- **Allure groups the same way.** The base fixture's `_bddLabels` sets:
  - Allure `epic` = the module folder;
  - `feature` = the Feature name;
  - `story` = the Scenario.
  
  The report's Behaviors tab then reads as Module → Capability → Scenario.
- **A `features/README.md`** lists the modules, what each covers, and the tag list. It is the map
  for anyone adding a scenario: find the module, add the scenario to its capability file, reuse
  its steps.
- `MAPPING.md` gains a column for the new module, so each old test shows where it went.
- Spectra's other projects follow the same rule (module folders, two tag dimensions), written into
  the spectra playbook in Task 13.

## Review Focus

1. **Common steps inside a project.** A common step must run inside a project whose test extends
   the base fixtures. Pinned in Task 3: one common step is used by the first Lanternreach scenario.
2. **Spectra without the game.** `pnpm typecheck` and `pnpm test:api` must pass with no
   Lanternreach checkout present, which is how spectra's own CI and forks run. Pinned in Task 2.
3. **Missing or wrong `LANTERNREACH_DIR`.** The run must stop at once with a message naming the
   variable and the expected folder, not with a wall of import errors. Pinned in Task 3.
4. **Scenarios lost during the port.** A test in the old suite with no scenario must fail the
   parity check by name. Pinned in Task 4 (the parity script) and run in every port task.
5. **A failed web shard.** It must still produce the merged report and leave the run red, not be
   hidden by `!cancelled()` report steps. Pinned in Task 11 (the report job's final check step).

---

### Task 1: Prism selector standard (prism repo)

**Files:**
- Modify: `prism/plugins/prism/skills/test-selectors/SKILL.md`, `prism/plugins/prism/.claude-plugin/plugin.json` (0.13.0 → 0.14.0), `prism/CHANGELOG.md`

**Interfaces:**
- Produces: the prefix table that Task 2's TypeScript union copies exactly.

**Changes:**
- Add six rows to the prefix table, each with its one-line meaning:
  - `text-`: dynamic text a test reads
  - `list-`: a list container
  - `item-`: an entry in a list that is not a table row
  - `panel-`: a tab panel
  - `group-`: a labelled group of items
  - `chip-`: a small tag or badge on an element
- Add a section **"XPath: one anchor, one hop"**, with the rule from Global Constraints and the
  spec's ✅/❌ examples. It says: "a second hop means the app is missing an id: add one".
- Add a section **"Mobile"**:
  - native Android `resource-id` / Compose `testTag`, iOS `accessibilityIdentifier` and React
    Native `testID` carry the same `{type}-{name}` value;
  - in a WebView (Capacitor) Maestro cannot see `data-testid`, so flows match a stable
    `aria-label` or visible text;
  - Maestro relative selectors follow the one-hop rule from an id or label; avoid `index:`.
- Add a line: "Test side: in spectra, page objects use `common/selectors` helpers (see spectra's
  playbook)."

- [ ] **Step 1:** Edit the skill, bump the version, and add a CHANGELOG entry
  `0.14.0: test-selectors adds text/list/item/panel/group/chip, XPath one-hop rule, mobile rules`.
- [ ] **Step 2:** Run prism's own checks if the repo has them (`ls scripts`; run any validate
  script). Expected: pass.
- [ ] **Step 3: Commit** on branch `feat/test-selectors-0.14` with
  `feat(test-selectors): more prefixes, XPath one-hop rule, mobile ids`. Do not push without the
  owner's go-ahead.

### Task 1b: Close Lanternreach's selector gaps (lanternreach repo)

The game was built before the standard covered everything the tests reach for, so this task fixes
the game first. Today's tests and flow find these without a test id:

- The town canvas, by CSS class `.world` (25 uses).
- The pointed-at townsperson, by `[data-pointer="true"]`. This is state, and it stays as an
  attribute filter on its testid (one hop).
- The Android flow taps visible copy: "Tap to begin", "Start", "Begin the day", "Talk to Pip.*",
  card titles and "Whisper".

**Files:**
- Modify: `lanternreach/src/app/components/WorldCanvas.svelte`, any component the audit flags, the
  elements the smoke flow taps, and `lanternreach/.claude/skills/lanternreach/references/testids.md`.

**Changes:**
- `WorldCanvas.svelte` root gets `data-testid="section-world"`. `data-status` stays as the ready
  state.
- Audit every interactive element and every element a test asserts on:
  - list them with `grep -rn "<button\|<input\|<a \|role=" src --include=*.svelte`, checking
    multi-line tags by hand;
  - each one without a `data-testid` gets one from the prism 0.14 table;
  - record what was added in `testids.md`.
- Mobile ids:
  - give the elements the smoke flow taps an HTML `id` equal to their testid;
  - on the emulator, run `maestro hierarchy` and check whether the WebView exposes them as
    `resource-id`;
  - **if it does**, Task 10's flow uses `id:`;
  - **if not**, each tapped element gets a stable `aria-label` that does not change with display
    copy, and the flow matches that label.
  - Record which in the ledger as a Ruling. If the emulator can't start locally, do the check in
    Task 12's first CI run, and keep `text:` until then.

- [ ] **Step 1:** In the game, add the ids. Run `npm run gate`. Expected: pass.
- [ ] **Step 2:** Run today's `e2e` suite with `.world` replaced by `section-world` in
  `e2e/support/ui.ts` and the specs. Expected: 236 passed, 2 skipped. This proves the new ids
  without changing behaviour; the old suite is deleted in Task 13 anyway.
- [ ] **Step 3: Commit** on `chore/selector-standard` in lanternreach:
  `chore: test ids for the town canvas and every tested element (prism test-selectors 0.14)`.
  Merging it to master deploys, so it needs the owner's go-ahead. It must land before Task 12, so
  the nightly run sees the ids.

### Task 2: Spectra common tier, demo clean-up, Playwright 1.66

**Files:**
- Create:
  - `packages/web/common/selectors.ts`
  - `packages/web/common/pages/base.page.ts` (moves from `pages/base.page.ts`)
  - `packages/web/common/fixtures/base.ts`
  - `packages/web/common/steps/screen.steps.ts`
  - `packages/web/common/support/audit.ts`
  - `packages/web/framework/selectors.test.ts`
- Move:
  - `features/api/*` → `projects/demo-api/features/`
  - `step-definitions/api/*` → `projects/demo-api/steps/`
  - `api/posts.client.ts` → `projects/demo-api/api/`
  - the API fixtures → `projects/demo-api/fixtures.ts`
- Delete:
  - `features/web/login.feature`
  - `step-definitions/web/login.steps.ts`
  - `pages/login.page.ts`, `pages/inventory.page.ts`
  - `fixtures/test.ts`, after its pieces move
- Modify:
  - `packages/web/playwright.config.ts`
  - `packages/web/package.json`: `@playwright/test` `^1.66.0`; scripts `test:api`, `test:framework`
  - `packages/shared/src/config/types.ts`: `web?`, `api?`, `mobile?` become optional, adding
    `layers: ('web'|'api'|'mobile'|'performance')[]`
  - `system-a.ts`: drop `web`; layers `api`, `performance`
  - `system-b.ts`: delete it, and its registry entry
  - `.github/workflows/web-tests.yml`: delete; `report.yml` is rewired in Task 11
  - `api-tests.yml`: on `workflow_dispatch` and pull requests only
  - `performance-tests.yml`: remove `schedule`

**Interfaces:**
- Produces, in `common/selectors.ts`:
  - `export const SELECTOR_TYPES = ['button','input','label','radio','checkbox','select','toggle','link','tab','modal','menu','status','row','card','section','text','list','item','panel','group','chip'] as const`
  - `export type SelectorType = typeof SELECTOR_TYPES[number]`
  - `export function testId(type: SelectorType, name: string): string`, which returns
    `` `${type}-${name}` ``. It throws if `name` is not kebab-case (`/^[a-z0-9]+(-[a-z0-9]+)*$/`).
  - `export function idPrefix(type: SelectorType, namePrefix: string): string`. It returns
    `` `[data-testid^="${type}-${namePrefix}"]` ``, for every element of one kind (all
    `row-hop-*`), and rejects a non-kebab prefix.
  - `export function anchoredXPath(type: SelectorType, name: string, hop?: string): string`. It
    returns `//*[@data-testid='<id>']` plus `hop`. It throws when `hop`:
    - has more than one step (more than one `/` or `//` group outside brackets);
    - contains a position (`[digit`);
    - contains `@class` or `@style`.
- Produces, in `common/pages/base.page.ts`, `BasePage` with:
  - `goto(path?)`
  - `byId(type, name): Locator`
  - shorthands `button(name)`, `text(name)`, `section(name)`, `row(name, key?)`
  - `all(type, namePrefix): Locator` (`page.locator(idPrefix(...))`)
  - `xpath(type, name, hop?): Locator` (`page.locator('xpath=' + anchoredXPath(...))`)
- Produces, in `common/fixtures/base.ts`:
  - `export const test`: playwright-bdd `test`, extended with the auto fixtures `_bddLabels` (moved
    from today's fixtures) and `_pageErrorGuard`. The guard fails the test on any `pageerror`,
    like Lanternreach's `pageErrorGuard`.
  - `export const { Given, When, Then } = createBdd(test)`
- Produces, in `common/steps/screen.steps.ts` (generic wording only):
  - `Then('the screen fits without sideways scroll')`
  - `Then('every control is at least {int}px')`
  - `When('I reload the page')`
  - `When('I go offline')`
  - `Then('the {string} button is visible')` → `button(name)`
- Produces, in `common/support/audit.ts`: Lanternreach's `e2e/support/audit.ts` with its
  project-free parts, i.e. `auditScreen(page)`.

- [ ] **Step 1: Failing tests** in `framework/selectors.test.ts`, as a Playwright project
  `framework` with no browser:
  - `testId('button','begin')` is `'button-begin'`; `testId('button','Begin')` throws.
  - `idPrefix('row','hop-')` is `'[data-testid^="row-hop-"]'`.
  - `anchoredXPath('list','ending-check',"//li[@data-ok='false']")` is
    `"//*[@data-testid='list-ending-check']//li[@data-ok='false']"`.
  - `anchoredXPath('label','doubt','/ancestor::section')` is accepted.
  - These hops throw:
    - `'/li[2]'` (position)
    - `"//li[@class='x']"` (class)
    - `'/ancestor::section/div'` (two hops)
  - `SELECTOR_TYPES` equals the 21 prefixes of prism 0.14 in table order.
- [ ] **Step 2:** Run `pnpm --filter @spectra/web exec playwright test --project=framework`.
  Expected: FAIL (module missing).
- [ ] **Step 3:** Implement and do the moves, deletions and config changes listed above.
  `playwright.config.ts`:
  - builds `projects` from the active system's `layers`;
  - always includes `framework`;
  - includes `api` for systems with the `api` layer, using `defineBddConfig` with features
    `projects/demo-api/features/**`, steps `common/steps/**` plus `projects/demo-api/steps/**`
    plus `projects/demo-api/fixtures.ts`;
  - leaves `lanternreach-*` to Task 3.
- [ ] **Step 4:** Run, with **no `../lanternreach` folder visible** (temporarily rename it, or run
  in a fresh clone):
  - `pnpm install`
  - `pnpm typecheck`
  - `pnpm --filter @spectra/web exec playwright test --project=framework`
  - `pnpm test:api`
  
  Expected: all pass. This pins Review Focus 2.
- [ ] **Step 5: Commit**
  `refactor(web): common tier with the selector standard; remove web/mobile demos; Playwright 1.66`.

### Task 3: The Lanternreach system and project skeleton

**Files:**
- Create:
  - `packages/shared/src/config/systems/lanternreach.ts`
  - `packages/web/projects/lanternreach/{game.ts,fixtures.ts,bdd.config.ts,tsconfig.json}`
  - `packages/web/projects/lanternreach/pages/{title,day,night,ending,journal,notebook,menu}.page.ts`
  - `packages/web/projects/lanternreach/steps/start.steps.ts`
  - `packages/web/projects/lanternreach/features/begin-journal.feature`
- Modify:
  - `systems/index.ts`: register it
  - `playwright.config.ts`: the `lanternreach-*` projects and webServer
  - `packages/web/package.json`: script `test:lanternreach` = `SYSTEM=lanternreach bddgen && playwright test --project=lanternreach-390 --project=lanternreach-360`
  - root `package.json`: `test:lanternreach`
  - root `tsconfig.json`: the default build excludes `packages/web/projects/lanternreach`

**Interfaces:**
- Produces:
  - system `lanternreach`:
    - `web`: dev and staging `http://localhost:4173`, prod `https://lanternreach.alanckl.com`
    - `mobile`: `{ android: 'app.lanternreach.game' }`
    - `layers`: `['web','mobile']`
  - `game.ts`:
    - `export const GAME_DIR: string`, from `LANTERNREACH_DIR`, defaulting to
      `path.resolve(spectraRoot, '../lanternreach')`.
    - At import it checks that `${GAME_DIR}/src/engine/index.ts` exists. If not, it throws
      `LANTERNREACH_DIR must point at a Lanternreach checkout (looked for <path>/src/engine/index.ts)`.
    - It re-exports what the steps need from `@lanternreach/engine`, `@lanternreach/app/copy`,
      `@lanternreach/app/badges`, `@lanternreach/app/explain` and
      `@lanternreach/engine/policies`.
  - The `@lanternreach/*` path alias lives in `projects/lanternreach/tsconfig.json` (for tsc) and
    is resolved at runtime by Playwright's TS loader through `tsconfig` paths. If the loader cannot
    resolve it, `game.ts` imports by relative path built from `GAME_DIR`, and a Ruling is recorded.
  - `fixtures.ts`:
    - `export const test`: the common base `test` plus page objects, `seed` (`pinSeed`, as in
      Lanternreach `e2e/support/ui.ts`), `freshPath` (an option, default false; sets the path key
      to full when false) and `storage` helpers;
    - `export const { Given, When, Then } = createBdd(test)`.
  - Page objects extend `BasePage`. Their methods are named for player actions (`begin()`,
    `openJournal()`, `whisperTo(step)`, `continueFromNight()`).
  - `webServer`: `{ command: 'npm run preview', cwd: GAME_DIR, url: 'http://localhost:4173', reuseExistingServer: !CI, timeout: 120_000 }`.
    The game must be built first (`npm ci && npm run build` in `GAME_DIR`), as today.

- [ ] **Step 1: Failing scenario:** port begin-journal's first test as `begin-journal.feature`:

```gherkin
@lanternreach
Feature: Begin and the Journal
  Scenario: Tap to begin opens the title
    Given I open the game for the first time
    When I tap to begin
    Then the title screen is shown
    And the screen fits without sideways scroll
```

  The last line is the common step, which pins Review Focus 1.
- [ ] **Step 2:** In `../lanternreach`, run `npm run build`. Then run `pnpm test:lanternreach`.
  Expected: FAIL (undefined steps).
- [ ] **Step 3:** Implement the system, `game.ts`, the fixtures, `title.page.ts` and the steps.
- [ ] **Step 4:** Run `pnpm test:lanternreach`. Expected: 2 passed (390 and 360).
- [ ] **Step 5:** Run `LANTERNREACH_DIR=/nope pnpm test:lanternreach`. Expected: it fails at once
  with the `LANTERNREACH_DIR must point at…` message (Review Focus 3).
- [ ] **Step 6: Commit** `feat(lanternreach): system, project skeleton, first scenario`.

### Task 4: Parity script

**Files:**
- Create: `packages/web/projects/lanternreach/parity.ts`, `packages/web/projects/lanternreach/MAPPING.md`
- Modify: `packages/web/package.json` (script `parity:lanternreach`)

**Interfaces:**
- `MAPPING.md` has one table row per old test: `old file | old test title | feature | scenario`.
  It is built from `npx playwright test --list --reporter=json` in `GAME_DIR` (119 titles).
- `parity.ts` reads `MAPPING.md` and the spectra `--list` JSON for the `lanternreach-390` project.
  It fails, naming the rows, when:
  - an old title has no row;
  - a row's scenario does not exist;
  - a scenario exists that no row names.
  
  It prints `parity: N/119 mapped`.

- [ ] **Step 1:** Generate `MAPPING.md` with every old title and an empty scenario column, except
  the Task 3 scenario.
- [ ] **Step 2:** Run `pnpm parity:lanternreach`. Expected: FAIL, `parity: 1/119 mapped`, listing
  118 unmapped titles (Review Focus 4).
- [ ] **Step 3: Commit** `test(lanternreach): parity map and check`.

### Tasks 5–9: Port the suite, one area per task

Each task follows these rules:
- Port the listed old files into the named features, steps and page objects.
- Fill their `MAPPING.md` rows.
- One old test becomes one scenario, or one Scenario Outline row. A test that loops over screens
  or people stays one scenario with a looping step.
- Assertions keep the old test's exact checks: the same engine-derived expected values, through
  `game.ts`.
- Old helpers become fixtures or page-object methods. `plans.ts` (`replay`, `POINTER`,
  `LIES_ONLY`, `SCENARIOS`) moves to `projects/lanternreach/support/plans.ts` and imports the game
  through `game.ts`.
- Steps that set up a test the old suite set up in code read as story lines:
  `Given a saved game on day 2 of seed 42`, `Given my Journal already holds the epilogue for that ending`.

Each task's steps are:
- **Step 1:** Write the features. Run `pnpm test:lanternreach --grep @<area>`. Expected: FAIL
  (undefined steps).
- **Step 2:** Implement the steps and page objects.
- **Step 3:** Run the same command. Expected: every scenario passes on both projects. Then run
  `pnpm parity:lanternreach`, which should show the count rising by this task's tests.
- **Step 4:** Commit `test(lanternreach): port <area>`.

Batches follow the **modules** of "Test organisation". An old test goes to the module it
checks, whichever old file it came from (the `MAPPING.md` module column records it):

| Task | Modules (folders) | Mostly from old files |
|---|---|---|
| 5 | `onboarding/`, `save/`, `quality/` offline and sound | begin-journal, guided, persistence, offline, sound |
| 6 | `day/`, `night/`, `quality/` reduced-motion | day, night-log, reduced-motion |
| 7 | `endings/`, `journal/` | full-run, collection, begin-journal |
| 8 | `quality/` layout | layout (21). Uses the common `screen` steps and `common/support/audit.ts`; layout checks loop over screens in one step |
| 9 | `town/` | events-visual, props. Screenshots attached with `testInfo.attach`; the 390-only skips stay (`@only-390`) |

`@slow` on real-speed scenarios maps to a 3× timeout in the config (the old `test.slow()`).

After Task 9, `pnpm parity:lanternreach` prints `parity: 119/119 mapped`, and `pnpm
test:lanternreach` gives 236 passed and 2 skipped.

### Task 10: Mobile: the Lanternreach flow, demo flows removed

**Files:**
- Create: `packages/mobile/flows/lanternreach/smoke.yaml`, from `lanternreach/maestro/smoke.yaml`;
  `packages/mobile/subflows/common/launch-clear.yaml`
- Delete: `packages/mobile/flows/{login,products,smoke}.yaml`, the Sauce Labs subflows
- Modify: `packages/mobile/config.yaml`, `packages/mobile/package.json` (test script uses
  `flows/lanternreach`), `.github/workflows/mobile-tests.yml`

**Changes:**
- The flow reads its appId from the env var `APP_ID`, which CI sets from the `lanternreach`
  system.
- Its selectors follow prism's mobile rules: `text:` on visible text or `aria-label`, and relative
  selectors one hop from a label.
- Update the strings for v1.3 copy where needed, checked against the Svelte sources in
  `GAME_DIR`.
- In `mobile-tests.yml`, a build step:
  - checks out the game (token);
  - sets up Node 24 and JDK 21;
  - runs `npm ci && npm run build && npx cap sync android && (cd android && ./gradlew assembleDebug)`;
  - installs `android/app/build/outputs/apk/debug/app-debug.apk`.
- The matrix has one suite: `{ name: "Lanternreach smoke", tags: "smoke", slug: lanternreach }`.

- [ ] **Step 1:** Run the flow locally if the emulator can start (≥4 GB free RAM). Otherwise record
  "verified on CI only" in the ledger and verify in Task 12.
- [ ] **Step 2: Commit** `test(mobile): Lanternreach smoke flow; Sauce Labs demo removed`.

### Task 11: The nightly regression workflow and report

**Files:**
- Create: `.github/workflows/lanternreach-regression.yml`
- Modify: `.github/workflows/report.yml` (it becomes the Pages publisher for the regression's
  results, called by it, or is folded into it), `.github/workflows/mobile-tests.yml`
  (`workflow_call` input for the game ref)

**The workflow:**
- Triggers: `schedule: cron "0 13 * * *"` and `workflow_dispatch` (input `ref`, default `master`).
- `web` job:
  - matrix `shard: [1,2,3,4]`, `fail-fast: false`, `runs-on: ubuntu-24.04`;
  - checks out spectra, and Lanternreach to `.targets/lanternreach` with `LANTERNREACH_TOKEN`
    (`persist-credentials: false`);
  - Node 24, then `npm ci && npm run build` in the game; pnpm install;
    `playwright install --with-deps chromium`;
  - `LANTERNREACH_DIR=$GITHUB_WORKSPACE/.targets/lanternreach pnpm --filter @spectra/web exec bddgen`,
    then `playwright test --project=lanternreach-390 --project=lanternreach-360 --shard=${{ matrix.shard }}/4`;
  - uploads `allure-results-web-lanternreach-${shard}` and the Playwright HTML report, with
    retention 14 days.
- `mobile` job: `uses: ./.github/workflows/mobile-tests.yml`, secrets inherited.
- `report` job:
  - `needs: [web, mobile]`, `if: ${{ !cancelled() }}`;
  - merges the web shards into one Allure report and builds the mobile report;
  - publishes to Pages under `/web/` and `/mobile/`, with a landing page, replacing `/web-api/`;
  - keeps the existing history seeding;
  - a **final step** fails the job when `needs.web.result` or `needs.mobile.result` is not
    `success` (Review Focus 5).
- `keepalive` job: `gautamkrishnar/keepalive-workflow` (pinned to a release SHA), or an
  equivalent that keeps the schedule alive. It runs on the schedule only.
- `permissions`: `contents: read`, `pages: write`, `id-token: write`, plus `actions: write` for
  keep-alive and the Pages artifact clean-up.

- [ ] **Step 1:** Validate the YAML with `actionlint` (`npx actionlint` or the Docker image).
  Expected: no errors.
- [ ] **Step 2: Commit** `ci: nightly Lanternreach regression (9 pm MYT), 4 web shards + Android, one report`.

### Task 12: First real run (owner steps plus verification)

- [ ] **Owner step:**
  - create the fine-grained token (Lanternreach only, Contents: read);
  - add it to spectra as `LANTERNREACH_TOKEN`;
  - make sure Pages is set to "GitHub Actions".
- [ ] **Owner step:** approve pushing `feat/lanternreach-regression` and merging it to spectra's
  default branch. Schedules only run from the default branch.
- [ ] Trigger `lanternreach-regression` by hand. Expected:
  - web green, 236 passed and 2 skipped across shards;
  - mobile green;
  - the Pages site shows `/web/` and `/mobile/`.
  
  Record the run URL.
- [ ] Break check:
  - locally, change one epilogue in `../lanternreach/src/app/copy.ts` without committing, rebuild,
    and run `pnpm test:lanternreach --grep @collection`. Expected: the epilogue scenarios fail.
  - run the old suite on the same change (`npx playwright test e2e/collection.spec.ts` in the
    game). Expected: the same tests fail.
  - revert.

### Task 13: Docs, then Lanternreach clean-up

**Files (spectra):**
- `README.md`
- `.claude/skills/spectra/SKILL.md`: add a "Tiers and the selector standard" section with the 7
  rules from the spec, "Adding a project", and the Lanternreach commands
- `docs/ARCHITECTURE.md`
- `docs/spectra-showcase.html`
- `site/`
- `references/ci-reporting.md`

**Files (lanternreach, branch `chore/tests-move-to-spectra`, after Task 12 is green):**
- delete `e2e/`, `playwright.config.ts`, `maestro/`;
- remove `@playwright/test` and the `test:e2e` script;
- `ci.yml` keeps only `npm run gate` on pull requests;
- the playbook (`SKILL.md`, `references/e2e.md`, `references/testids.md` note) points to spectra
  for browser and mobile tests.

- [ ] **Step 1:** Write the docs. Run `pnpm typecheck && pnpm test:api`. Expected: pass.
- [ ] **Step 2:** Run the Lanternreach changes, then `npm run gate` in the game. Expected: pass,
  with no references to `e2e/` left (`grep -r "e2e/" .claude src` is empty, except history docs).
- [ ] **Step 3: Commit** each repo. Pushing the game's master deploys it, so it needs the owner's
  go-ahead.
