# Spectra — Architecture & Scripting Guide

A beginner-friendly map of how this repo is wired and what to keep in mind when you
start writing tests. If you ever feel lost in the folder structure, start here.

- **Project root:** the `spectra/` repo folder (the one containing `pnpm-workspace.yaml`).
- **Golden rule:** open *this* folder as your VS Code workspace root, and run every
  `pnpm` command from inside it.
- **App under test:** [Lanternreach](https://lanternreach.alanckl.com), a pixel rumour game
  (web + Android). The API and performance layers keep small demos.

---

## 1. The big picture — one roof over four toolkits

`spectra` is a **monorepo**: one roof over **four test packages**, each owning a different
kind of testing. They share one config "brain".

```
spectra/  ← pnpm workspace root (you run pnpm from HERE)
│
├── packages/shared/        🧠 THE BRAIN — no tests, just config + data
│                              "which app? which URL? which environment?"
│                              everyone imports from here as @spectra/shared
│
├── packages/web/           🌐 WEB + API tests (same Playwright runner, Gherkin)
│     ├── common/              tier 1: what any app can use
│     └── projects/<name>/     tier 2: one project (lanternreach, demo-api)
│
├── packages/mobile/        📱 MOBILE tests (Maestro YAML flows, one folder per project)
│
└── packages/performance/   ⚡ LOAD tests (k6, the mock-API demo)
```

```
                    ┌─────────────────────┐
                    │  @spectra/shared    │   getConfig() returns:
                    │  (the brain)        │   • system + its layers
                    └─────────┬───────────┘   • webBaseUrl / apiBaseUrl / appId
                              │               • timeout / retries / headless
          ┌───────────────────┼───────────────────┐
          │ imports           │ app id via -e     │ (reads same env vars)
          ▼                   ▼                   ▼
   ┌────────────┐      ┌────────────┐      ┌──────────────┐
   │    web     │      │   mobile   │      │ performance  │
   │ Playwright │      │  Maestro   │      │     k6       │
   └────────────┘      └────────────┘      └──────────────┘
          │                   │                   │
          └───────────────────┴───────────────────┘
                              ▼
                  Reporting: Allure (functional) + Grafana (perf)
```

The `SYSTEM` / `ENV` environment variables are the **single knob** that changes what
everything points at. You never hardcode a URL in a test — you ask `getConfig()`.

| Env var | Values | Default | Controls |
| --- | --- | --- | --- |
| `SYSTEM` | `lanternreach`, `system-a` | `system-a` | Which app (URLs, app ids, which layers exist) |
| `ENV` | `dev`, `staging`, `prod` | `dev` | Which environment of that app |
| `LANTERNREACH_DIR` | a path | `../lanternreach` | The game checkout the web suite builds and imports |
| `PLATFORM` | `android`, `ios` | `android` | Which mobile app id resolves |

Each system declares its **layers**: `lanternreach` has `web` + `mobile`; `system-a` (the
demos) has `api` + `performance`. Playwright only creates the projects the active system has.

---

## 2. How ONE test flows through the layers (the key mental model)

A web test is split across **files that each have one job**. Here is a real Lanternreach
test, traced top to bottom.

```
┌─ 1. WHAT to test (business language) ──────────────────────────────┐
│  projects/lanternreach/features/save/resume.feature                │
│                                                                    │
│    Scenario: Whispering saves the game                             │
│      Given I have started a new game        ◄── plain English      │
│      When I play day 1 up to its night                             │
│      Then the save matches the engine after day 1's whisper        │
└───────────────────────────┬────────────────────────────────────────┘
                            │  each line is matched, by text, to…
                            ▼
┌─ 2. HOW each sentence maps to an action ───────────────────────────┐
│  projects/lanternreach/steps/run.steps.ts                          │
│                                                                    │
│    When('I play day {int} up to its night', async ({ player }, day)│
│      => player.playDay(player.run.steps[day - 1]))                 │
│    Then("the save matches the engine after day {int}'s whisper",   │
│      … expect(await player.readSave())                             │
│            .toEqual(viaJson(player.run.afterWhisper[day - 1])))    │
└────────────────────────────┬───────────────────────────────────────┘
                            │  the expected save comes from the GAME's own engine (game.ts)
                            ▼
┌─ 3. WHERE things are on the screen (page objects) ─────────────────┐
│  projects/lanternreach/pages/day.page.ts   extends BasePage        │
│                                                                    │
│    readonly whisperButton = this.button('whisper');                │
│    async talkTo(id) { await this.button(`townsperson-${id}`)… }    │
│                         ▲                                          │
│                         └── data-testid="button-whisper": the ONLY │
│                             place that knows how to find elements  │
└────────────────────────────┬───────────────────────────────────────┘
                            │  page objects and the Player are handed to steps via…
                            ▼
┌─ 4. WIRING — fresh fixtures for every scenario ────────────────────┐
│  projects/lanternreach/fixtures.ts                                 │
│                                                                    │
│    test = webTest.extend({ player: … new Player(page) })           │
│    export const { Given, When, Then } = createBdd(test)            │
│                   ▲                                                │
│  common/fixtures/base.ts (webTest): page-error guard, Allure       │
│  labels, layout audit — shared by every project                    │
└────────────────────────────────────────────────────────────────────┘
```

When you read `async ({ player }) => …`, that `player` isn't magic — `fixtures.ts`
builds it fresh for each scenario and injects it. `Player` (`support/player.ts`) holds the
session: the seed, the run being replayed, and the page objects for each screen.

**Why several files instead of one script?** Because each changes for a different reason:

- The game moved a button → fix **only** the page object (or the app's testid).
- New test case using existing steps → add **only** a Scenario; write zero code.
- New kind of action → add **one** step definition, then reuse it forever.
- The game's rules changed → expectations follow automatically: they come from the game's
  engine through `game.ts`, not from numbers copied into tests.

### The auto-generated layer: `.features-gen/`

`bddgen` reads your `.feature` files and **auto-generates** Playwright spec files into
`.features-gen/<project>/`. It is gitignored and **you never touch it**. Test commands
run `bddgen && playwright test`.

---

## 3. Web & API — tiers, standards and linkage

### 3.1 Three tiers

```
packages/web/
├── common/                     TIER 1 — any web app, no project words
│   ├── steps/screen.steps.ts     "I reload the page", "I go offline",
│   │                             "the screen fits without sideways scroll", …
│   ├── fixtures/base.ts          base test every project extends
│   ├── pages/base.page.ts        BasePage: goto + selector helpers
│   ├── selectors.ts              the selector standard as code
│   └── support/                  layout audit, Gherkin linter
├── framework/                  spectra's own tests of common/ (no browser)
├── projects/
│   ├── lanternreach/           TIER 2 — one project
│   │   ├── features/<module>/    onboarding save day night endings journal town quality
│   │   ├── steps/<subject>       sentences by subject: setup, run, title, day, talk,
│   │   │                         town, props, night, ending, journal, guided, quality
│   │   ├── STEPS.md              generated list of every sentence (pnpm steps:catalogue)
│   │   ├── pages/                title day night ending journal menu (extend BasePage)
│   │   ├── support/              Player, run plans, layout log, town and stage helpers
│   │   ├── fixtures.ts           extends the common base test
│   │   ├── game.ts               the ONLY file that imports the game's code
│   │   ├── bdd.config.ts         its Playwright projects (390 and 360 phones)
│   │   └── MAPPING.md, parity.ts every old game test → its scenario(s)
│   └── demo-api/               the JSONPlaceholder example, same shape
└── playwright.config.ts        builds projects from the active SYSTEM
```

The rules:

1. **A step's wording decides its tier.** Makes sense for any app → `common/`. Needs a
   project word ("whisper", "Journal") → that project.
2. **Selectors live only in page objects.** Common steps never hold a locator.
3. **A project sees common steps plus its own, never another project's** (its BDD config
   lists both folders), so two projects can each have "the Journal opens" without clashing.
4. **A project's fixtures extend the common base test.**
5. **Only `game.ts` touches the app's source.** If the game's code moves, one file changes.
6. **Promote, don't pre-share.** A helper moves to `common/` when a second project needs it.
7. **Adding a project** = a system file in `shared`, a folder under `web/projects/` (and
   `mobile/flows/`), one line in the system registry. Nothing in `common/` changes.

### 3.2 The selector standard

Every element a test touches carries `data-testid="{type}-{name}"` (the prism
`test-selectors` standard, shared with the app code): `button-begin`, `text-grade`,
`row-hop-3`, `section-world`. `common/selectors.ts` holds the fixed type list; `BasePage`
turns it into helpers, so a page object cannot write a prefix outside the standard or a raw
testid string:

```ts
this.button('whisper')                                  // [data-testid="button-whisper"]
this.row('hop', 3)                                      // row-hop-3
this.all('row', 'hop-')                                 // every row-hop-*
this.xpath('list', 'ending-check', "//li[@data-ok='false']")   // anchored, one hop
```

**XPath** is allowed but always **starts from a testid** and takes **at most one hop**
(one axis step or one filter); positions, classes and styles are rejected. Needing a second
hop means the app is missing a testid — add it to the app instead of lengthening the path.

### 3.3 The Gherkin standard (enforced)

`common/support/gherkin-style.ts` lints every `.feature` under `projects/` as part of
`pnpm test:framework`:

1. A Feature has a tag and a user story: `As a …` / `I want …` / `So that …`.
2. Steps run **Given → When → Then**; And/But continue the keyword above and never start a
   scenario.
3. **Exactly one When block** and at least one Then; Given is optional. A deliberate end-to-end
   story tagged `@journey` may chain When → Then pairs (Givens first, each When with its Then).
4. A Background holds Given steps only.
5. No implementation words: click, testid, XPath, CSS, selector, locator.
6. Scenario names are unique, start with a capital, and end without a full stop.

A journey that used to check state midway becomes several scenarios, each building its
context with Givens. That is why 119 old game tests became 175 scenarios.

### 3.4 Run-time trace — the WEB path

```
features/save/resume.feature  "When I play day 1 up to its night"
        │  bddgen matches the text →
        ▼
steps/run.steps.ts    When(…, ({ player }, day) => player.playDay(…))
        ▼
support/player.ts     playDay → day.beginTheDay() → day.whisper(step)
        ▼
pages/day.page.ts     talkTo(target) → this.button(`townsperson-${id}`).click()
        ▼
common/pages/base.page.ts   button() → page.getByTestId('button-townsperson-pip')
        │
        └── page loaded from baseURL = config.webBaseUrl (localhost:4173, the game's
            `npm run preview`, started by Playwright's webServer from LANTERNREACH_DIR)
```

### 3.5 Run-time trace — the API path (no browser)

```
projects/demo-api/features/posts.feature   "When I request post 1"
        ▼
projects/demo-api/steps/posts.steps.ts     postsClient.getPost(1)
        ▼
projects/demo-api/api/posts.client.ts      request.get('/posts/1')
        └── baseURL = config.apiBaseUrl (project "api", system-a)
```

### 3.6 The trigger

```
pnpm test:lanternreach         (packages/web/package.json)
   = SYSTEM=lanternreach bddgen          → .features-gen/lanternreach/
   && SYSTEM=lanternreach playwright test --project=lanternreach-390 --project=lanternreach-360
```

`playwright.config.ts` adds the Lanternreach projects only when `SYSTEM=lanternreach`, and the
project has its own `tsconfig.json` left out of spectra's `tsc -b`, so spectra's default
checks never need the private game.

### 3.7 Parity: proving nothing was lost

`MAPPING.md` lists every old Lanternreach browser test with the scenario(s) that replace it.
`pnpm parity:lanternreach` fails on an unmapped test, a scenario that doesn't exist or sits in
the wrong module folder, or a scenario no row names. It prints `parity: 119/119 mapped`.

---

## 4. Mobile (Maestro) — file linkage

No codegen, no page objects, no imports — **what you write is what runs**. The only
linking mechanism is `runFlow` (one YAML file pulls in another).

```
packages/mobile/
├── config.yaml                  ⚙️ flows: "flows/*/*.yaml" (one folder per project)
├── flows/
│   └── lanternreach/smoke.yaml  📋 first launch → Day 1 → whisper → Night 1 log
├── subflows/
│   └── common/launch-clear.yaml 🔁 launch with cleared state (any app)
└── apps/                        📦 local app builds (gitignored)
```

### Key facts

- **The app** is Lanternreach's web build wrapped by Capacitor: a **WebView**. Maestro reads
  it through Android accessibility, which shows visible text and `aria-label` but **not**
  `data-testid`. So flows match visible text (regexes over the whole text:
  `'Talk to Pip.*'`). Native apps would use `id:` with the same `{type}-{name}` value.
- **`appId`** comes from `${APP_ID}`, passed with `-e APP_ID=app.lanternreach.game`
  (the `lanternreach` system's `mobile.android`).
- **The APK is built on CI** from the same game checkout:
  `npm ci && npm run build && npx cap sync android && ./gradlew assembleDebug`.
- **On CI** the `mobile` job of the nightly builds the APK and runs the flows on one emulator,
  side by side with the web shards; its JUnit file has a unique name so the report job can merge it.
- Discover real labels live with `pnpm --filter @spectra/mobile studio`.

---

## 5. Performance (k6) — file linkage

A different shape (no Gherkin), but the **same "reuse the action, vary the profile"**
philosophy: one shared user journey, many load profiles.

```
packages/performance/
├── src/
│   ├── config.ts            🧠 standalone config resolver (apiBaseUrl)
│   ├── lib/
│   │   ├── journey.ts       🔁 the reusable user journey (shared by load/stress/soak)
│   │   └── summary.ts       📄 writes a JSON+HTML report per run
│   └── scenarios/           📋 the TESTS (one file = one load profile)
│       ├── smoke.ts             1 VU / 1 iteration
│       ├── load.ts              ramp to peak + hold
│       ├── stress.ts  soak.ts  breakpoint.ts
├── thresholds.ts            ✅ pass/fail SLA gates (k6 exits non-zero on breach)
├── docker-compose.yml       🐳 influxdb + grafana + mockapi + k6 services
└── grafana/provisioning/    📊 auto-provisioned dashboard + datasource
```

### Import graph

```
scenarios/load.ts ──imports──► lib/journey.ts ──imports──► config.ts  (apiBaseUrl)
      │                              │                          │
      │ imports                      └─ http.get(...) the API   └─ reads k6 __ENV:
      ├──► thresholds.ts  (journeyThresholds = the pass/fail gate)   BASE_URL / SYSTEM / ENV
      └──► lib/summary.ts (makeHandleSummary = report writer)

scenarios/smoke.ts ──imports──► config.ts (calls apiBaseUrl directly, no journey)
      ├──► thresholds.ts  (defaultThresholds)
      └──► lib/summary.ts
```

### How a scenario file is shaped

Every scenario exports the three things k6 looks for:

| Export | Role | Example |
| --- | --- | --- |
| `options` | the test SHAPE — VUs/stages + thresholds | `load.ts`: ramp 0→20 VUs |
| `default function` | what each VU runs every iteration | calls `userJourney()` |
| `handleSummary` | writes the per-run report | `makeHandleSummary('load')` |

### Key facts

- ⚠️ **Local imports MUST end in `.ts`** (`from '../lib/journey.ts'`). k6 v2 does not
  auto-append the extension — omit it and the run fails to load.
- **`config.ts` is standalone** — k6's Goja runtime can't import `@spectra/shared`, so
  it re-implements the same SYSTEM/ENV pattern reading k6's `__ENV`. An explicit
  `-e BASE_URL=…` always wins.
- **`thresholds.ts` is the gate:** a breached threshold makes k6 exit non-zero → CI
  fails. `journeyThresholds` even sets per-endpoint SLAs via `{name:…}` / `{group:…}`
  tags emitted by `journey.ts`.
- **Never load-test the public demos** — point `BASE_URL` at your own target or the
  bundled `mockapi`.

### Run-time / trigger

```
pnpm --filter @spectra/performance docker:load
   = docker compose run --rm k6 run src/scenarios/load.ts
        → k6 reads `options`  (ramp to 20 VUs)
        → runs `default()` per VU/iteration → userJourney() → http.get(apiBaseUrl()+...)
        → checks results against thresholds.ts  (pass/fail gate)
        → handleSummary writes reports/<scenario>-<ts>/report.{json,html}
```

---

## 6. ✅ Checklist: things to note when you start scripting

1. **Always run `pnpm` from inside `spectra/`** (otherwise `ERR_PNPM_NO_PKG_MANIFEST`).
2. **Never edit `.features-gen/`** — edit `.feature` files; `bddgen` rebuilds the rest.
3. **Put the scenario in its module folder** (`features/day/`, `features/journal/`, …) and
   reuse existing step lines first.
4. **A new web test touches 1–3 files:** a Scenario; a step if the sentence is new; a
   page-object method if the element is new. **Never a selector in a step file.**
5. **Missing testid?** Add `data-testid="{type}-{name}"` to the app, don't write a long XPath.
6. **Import `Given/When/Then` from your project's `fixtures.ts`** — never from `playwright-bdd`.
7. **Run `pnpm test:framework`** before the suite: it lints your Gherkin in seconds.
8. **Never hardcode URLs or environments.** Ask `getConfig()`; switch with `SYSTEM` / `ENV`.
9. **Expected values come from the app's engine** (`game.ts`), not copied numbers.
10. **VS Code's "Undefined step" squiggle is cosmetic.** The test run is the truth.

---

## 7. Quick command reference

```bash
pnpm install                                                  # first time
pnpm --filter @spectra/web exec playwright install chromium   # first time (browsers)

pnpm test:framework      # spectra's own checks + Gherkin linter (seconds, no browser)
pnpm test:lanternreach   # Lanternreach web regression, both phone sizes (~12 min)
pnpm parity:lanternreach # old game tests → scenarios: 119/119
pnpm test:mobile         # Maestro, Lanternreach (emulator running, APK installed)
pnpm test:api            # API demo
pnpm test:performance    # k6 smoke demo
pnpm report              # build + open a local Allure report
```

---

## 8. File-by-file cheat sheet

**Web / API**

| You want to… | Open this |
| --- | --- |
| Add/adjust a test case | `packages/web/projects/<name>/features/<module>/*.feature` |
| Find an existing sentence | `projects/<name>/STEPS.md` (generated; `pnpm steps:catalogue`) |
| Define what a new sentence does | `projects/<name>/steps/<subject>.steps.ts`, beside the page object it talks about (or `common/steps/` if any app could use it) |
| Add/fix how an element is found | `projects/<name>/pages/*.page.ts` |
| Change what every page object can do | `common/pages/base.page.ts`, `common/selectors.ts` |
| Change the Gherkin rules | `common/support/gherkin-style.ts` (+ `framework/gherkin-style.test.ts`) |
| Wire a new fixture | `projects/<name>/fixtures.ts` |
| Read the game's code for expectations | `projects/lanternreach/game.ts` (only there) |
| Map an old test to scenarios | `projects/lanternreach/MAPPING.md` |
| Add/fix an API call | `projects/demo-api/api/*.client.ts` |

**Mobile (Maestro)**

| You want to… | Open this |
| --- | --- |
| Add a mobile test | `packages/mobile/flows/<project>/*.yaml` |
| Add/reuse a shared action | `packages/mobile/subflows/{common,<project>}/*.yaml` |
| Find a real label | `pnpm --filter @spectra/mobile studio` |

**Performance (k6)**

| You want to… | Open this |
| --- | --- |
| Add/adjust a load profile | `packages/performance/src/scenarios/*.ts` |
| Change the shared user journey | `packages/performance/src/lib/journey.ts` |
| Change pass/fail SLAs | `packages/performance/thresholds.ts` |

**Shared (all layers)**

| You want to… | Open this |
| --- | --- |
| Add a project / change its URLs or app ids | `packages/shared/src/config/systems/*.ts` + `systems/index.ts` |
| Change timeouts / retries per env | `packages/shared/src/config/environments/` |
| Generate fake test data | `packages/shared/src/data/factories.ts` |

---

## 9. CI (GitHub Actions)

| Workflow | When | What |
| --- | --- | --- |
| `lanternreach-regression.yml` | nightly 13:00 UTC (**9 pm Malaysia**) + by hand (all / web / android) | 4 web shards + Android → one Pages report |
| `api-tests.yml` | pull requests + by hand | API demo |
| `performance-tests.yml` | by hand | k6 demo |

```
           ┌─ web shard 1/4 ─┐
nightly ───┼─ web shard 2/4 ─┤
 9 pm MYT  ├─ web shard 3/4 ─┼──► report ──► GitHub Pages  /lanternreach/web/  /lanternreach/mobile/
           ├─ web shard 4/4 ─┤        └── fails the run if any suite failed
           └─ mobile ────────┘
```

- **The game is private; spectra is public.** CI checks the game out into
  `.targets/lanternreach` with the `LANTERNREACH_TOKEN` secret (fine-grained, read-only, that
  repo only), never printed and not kept in `.git` (`persist-credentials: false`).
- **Variables** are set in each job's `env:` (`SYSTEM: lanternreach`, `LANTERNREACH_DIR`).
  Mobile gets the app with `-e APP_ID=…`; k6 with `-e BASE_URL=…`.
- **Free plan fit:** public repo → free standard runners; 6 jobs at once. No pull-request
  trigger for the regression; the nightly is the safety net.
- **Keepalive:** GitHub turns schedules off after 60 days without a commit; a small job
  re-enables the workflow through GitHub's API on every scheduled run.
- **Pick the game version** by hand: "Run workflow" → `ref` (branch, tag or commit).

---

## 10. Setting the env locally (Windows)

`getConfig()` reads `process.env.SYSTEM` / `ENV` — set them in your shell first. The package
scripts already set `SYSTEM=lanternreach` for you (pnpm's shell emulator makes the
`VAR=value cmd` form work on Windows too). For one-off commands:

**PowerShell:**

```powershell
$env:SYSTEM = "lanternreach"; $env:LANTERNREACH_DIR = "C:\path\to\lanternreach"
pnpm --filter @spectra/web exec playwright test --project=lanternreach-390 -g "Whispering"
Remove-Item Env:SYSTEM, Env:LANTERNREACH_DIR   # back to defaults
```

> ⚠️ `$env:` vars **persist for the whole terminal session**.

**Git Bash:** `SYSTEM=lanternreach pnpm --filter @spectra/web exec bddgen`

- **Mobile (Maestro)** ignores SYSTEM/ENV; the app is the `-e APP_ID=…` flag.
- **Performance (k6)** prefers per-run `-e` flags; `-e BASE_URL=…` wins over SYSTEM/ENV.

---

## 11. Reporting: one site, one folder per project

Web and mobile produce structurally different results (web: rich Gherkin *with steps*;
mobile: flat JUnit, no steps), so each project publishes **two Allure reports**, in its own
folders on one Pages site, with a dashboard in front:

```
<pages>/                       → dashboard: every project's latest status, counts, links
<pages>/lanternreach/web/      → Lanternreach web: Behaviors by feature/story, steps, traces
<pages>/lanternreach/mobile/   → Lanternreach Android: the Maestro suites
<pages>/<next-project>/web/    → added by that project's first publish
```

- **Projects never overwrite each other.** Pages serves the `gh-pages` branch; a publish
  (`.github/actions/publish-report` → `scripts/pages/publish.sh`) changes only its own
  `<project>/<platform>/` folder and the dashboard, and pushes with a lease, starting again if
  another project published first. Each publish replaces the branch with one commit, so it
  never grows.
- **Shards merge** into one web report (`download-artifact` with `merge-multiple`).
- **Trend/history** needs the previous report's `history/` copied in before
  `allure generate`; the publish takes it from that platform's own folder on `gh-pages`, so
  each trend grows run by run.
- **Environment widget:** web values come from `getConfig()` (`fixtures/global-setup.ts`),
  plus `Game.Ref`, `Spectra.Commit` and `CI.Run`; mobile shows `Platform` and `Mobile.App`.
- **Behaviors tab:** the common base fixture labels every scenario
  `feature` = Gherkin Feature, `story` = Scenario.
- **Retries happen inside the run** (Playwright `retries: 1` on CI), so Allure shows each
  attempt under Retries and marks the test **flaky** — one test, one trend point.
- **Traces:** each shard also uploads its Playwright HTML report (traces embedded) for 14 days.

Locally, `pnpm report` builds one unified report from `allure-results/`.

---

> See also: `README.md`, and the `spectra` playbook (`.claude/skills/spectra/`) for the
> standards in short form and environment provisioning.
