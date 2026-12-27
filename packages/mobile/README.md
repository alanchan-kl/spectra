# @spectra/mobile

Mobile tests written as [Maestro](https://maestro.mobile.dev) YAML flows. What you write is what
runs: no code generation, no page objects. Shared steps are subflows pulled in with `runFlow`.

## What it tests

**Lanternreach on Android** (`app.lanternreach.game`): the game's web build wrapped by Capacitor.
The APK is built from the game's code on every nightly run (see
the `mobile` job in `.github/workflows/lanternreach-regression.yml`), installed on an emulator, and the smoke flow plays from
first launch to the first Night log.

## Layout

```
config.yaml                     flows/*/*.yaml (one folder per project)
flows/lanternreach/smoke.yaml   first launch → Day 1 → whisper → Night 1 log
subflows/common/                fragments any app can use (launch-clear.yaml)
subflows/<project>/             fragments one project uses
apps/                           local app builds (git-ignored)
```

## Run it

Emulator running, APK installed (build steps in the game: `npm ci && npm run build &&
npx cap sync android && (cd android && ./gradlew assembleDebug)`):

```bash
pnpm test:mobile                              # from the repo root
pnpm --filter @spectra/mobile test:smoke      # only flows tagged smoke
pnpm --filter @spectra/mobile test:junit      # JUnit for Allure (../../allure-results)
pnpm --filter @spectra/mobile studio          # find real labels on screen
```

## Selectors

Follow the shared standard (prism `test-selectors`):

- **Native apps:** `id:` with the same `{type}-{name}` value the web uses for `data-testid`.
- **WebView apps such as Lanternreach:** Maestro cannot see `data-testid`, so flows match the
  visible text or a stable `aria-label` (Maestro text matching is a regex over the whole text:
  `'Talk to Pip.*'`, and `?` needs escaping).
- Relative selectors (`below`, `childOf`) at most one hop from an id or label; avoid `index:`.

## Adding a project

Add `flows/<project>/`, put the app id in `packages/shared/src/config/systems/<project>.ts`
(`mobile.android` / `mobile.ios`), pass it as `-e APP_ID=…`, and add a mobile job for it to
its nightly workflow. More detail: `.claude/skills/spectra/references/mobile-maestro.md`.
