# Writing tests — tiers, selectors, Gherkin, layout

Read when adding a scenario, a step, a page object or a whole project.

## Three tiers

```
packages/web/
  common/                       TIER 1: any web app, no project words
    steps/screen.steps.ts         "I reload the page", "I go offline", "the screen fits without
                                  sideways scroll", "every control is at least {int}px",
                                  "the {string} button is visible / fully on screen",
                                  "nothing in the {string} section is cut off"
    fixtures/base.ts              base test: page-error guard, Allure feature/story labels, audit
    pages/base.page.ts            BasePage: goto + the selector helpers below
    selectors.ts                  the type list and testId / idPrefix / anchoredXPath
    support/audit.ts              layout audit (overflow, target size, in viewport)
    support/gherkin-style.ts      the Gherkin linter
  framework/                    spectra's own tests of common/ (project "framework")
  projects/<name>/              TIER 2: one project
    features/<module>/*.feature
    steps/<subject>.steps.ts      grouped by subject, beside the page objects (see below)
    pages/*.page.ts               extend BasePage; named getters for every element steps use
    support/*.ts                  project helpers (Lanternreach's Player, browser-wide checks)
    STEPS.md                      generated catalogue of every sentence (pnpm steps:catalogue)
    fixtures.ts                   extends the common base test; exports Given/When/Then
    bdd.config.ts                 features + common/steps/** + own steps; Playwright projects
```

Lanternreach's steps, by subject: `setup` (Givens that prepare a scenario), `run` (playing a
scripted run; meters and save vs the engine), `title`, `guided` (Wren), `day`, `talk` (people,
hints, notebook), `town`, `props` (props, wish, effects), `night`, `ending`, `journal`, `quality`
(layout fit, offline, install, fonts). A sentence used by many modules still has one home.

Steps import `Given/When/Then` from their project's `fixtures.ts`, never from playwright-bdd.
playwright-bdd matches steps by text and ignores the keyword, so a step defined with `Given` can
be used after `When`; define it with the keyword it is most often used with.

## Selector standard

Every element a test touches carries `data-testid="{type}-{name}"`. `{name}` is kebab-case.
Types (`common/selectors.ts`, from prism `test-selectors` 0.14):
`button input label radio checkbox select toggle link tab modal menu status row card section`
plus `text` (dynamic text a test reads), `list` (a list container), `item` (an entry that is not
a table row), `panel` (a tab panel), `group` (a labelled group), `chip` (a small tag on an element).

In page objects:

| Helper | Gives |
|---|---|
| `this.button('begin')` / `text()` / `section()` | `getByTestId('button-begin')` |
| `this.row('hop', 3)` | `row-hop-3` |
| `this.byId('item', 'badge-first-win')` | any type |
| `this.all('row', 'hop-')` | every `row-hop-*` |
| `this.xpath('list', 'ending-check', "//li[@data-ok='false']")` | testid anchor + one hop |

XPath rules: start from a testid; at most one hop (one axis step or one filter); no positions,
classes or styles; text only when the text is what the test checks. Needing a second hop means
the app is missing a testid — add it to the app. Page objects never write raw testid strings.

Maestro: native apps use `id:` with the same `{type}-{name}`. WebView apps (Lanternreach on
Capacitor) cannot expose `data-testid` to Maestro, so flows match visible `text:` or a stable
`aria-label`; relative selectors (`below`, `childOf`) at most one hop from a label; avoid `index:`.

## Gherkin standard

Checked by `lintFeature` in `common/support/gherkin-style.ts`; the framework test runs it over
every `.feature` under `projects/`.

1. A Feature has a tag and a user story: `As a …` / `I want …` / `So that …`.
2. Steps run Given → When → Then. And/But continue the keyword above and never start a scenario.
3. Exactly one When block (more actions of the same behaviour join it with And) and at least one
   Then. Given is optional. **Exception:** a deliberate end-to-end story tagged `@journey` (on the
   scenario, its Rule or its Feature) may chain When → Then pairs. Givens still come first, every
   When block needs its Then, and a `@journey` with one When is flagged. Use it sparingly: split
   scenarios name the broken behaviour exactly, a journey stops at its first failure.
4. A Background holds Given steps only.
5. No implementation words: click, tap on, testid, XPath, CSS, selector, locator, `button-…`.
6. Scenario names are unique in a feature, start with a capital, and end without a full stop.

A journey that used to check state midway becomes several scenarios, each building its context
with Givens (e.g. `Given I have played day 1 up to its night`). Outlines name their rows with
`Examples: <column>`. Tags: the project (`@lanternreach`), the module, `@regression`, plus
`@slow` (3× timeout), `@journey` (see rule 3), `@layout`, `@offline`, `@visual`, `@only-390` (skipped at 360 by
`grepInvert`, so reports show no skips).

## Lanternreach specifics

- Modules: `onboarding/ save/ day/ night/ endings/ journal/ town/ quality/`.
- `game.ts` is the only importer of the game's code (`engine`, `policies`, `copy`, `badges`,
  `store`, `explain`, `frame`, `staging`), via top-level-await dynamic imports from `GAME_DIR`.
  Its own `tsconfig.json` is excluded from spectra's `tsc -b`, so default checks never need the
  private repo.
- `support/player.ts` (`Player`) holds the session: seed, run plan, fresh path, memo of what was
  played; `prepare()` applies init scripts once before the first load. Givens drive it.
- `MAPPING.md` maps every old game test to its scenario(s) (`<br>`-separated); `parity.ts` fails on
  an unmapped row, a missing or misplaced scenario, or an orphan scenario. Scenarios new in spectra
  get a row with old file `(new)` under "Added in spectra" (checked, not counted in 119/119);
  `parity.test.ts` (node --test) covers the check itself.
- Projects `lanternreach-390` (390×844) and `lanternreach-360` (360×640), touch on.

## Adding a project

1. `packages/shared/src/config/systems/<name>.ts` (URLs per env, app ids, `layers`) and one line
   in `systems/index.ts`.
2. `packages/web/projects/<name>/` with the shape above; `bdd.config.ts` exports its Playwright
   projects, pushed in `playwright.config.ts` only when `SYSTEM=<name>`.
3. `packages/mobile/flows/<name>/` if it has an app; reuse `subflows/common/`.
4. A job in a workflow (or a new nightly) and its report path.
Nothing in `common/` changes; promote a helper to `common/` when a second project needs it.
