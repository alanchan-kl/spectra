# Mobile — Maestro, emulator, CI

Read when running mobile flows, touching the Android toolchain, writing flows, or
debugging the mobile CI job. For how mobile results reach Allure, see
[`ci-reporting.md`](ci-reporting.md).

## Local Android toolchain — PROVISIONED & VERIFIED (2026-06-12)

- **Maestro 2.6.0** at `%USERPROFILE%\maestro\bin` (on user PATH; native Windows, **no WSL**).
- **Android Studio + SDK** at `%LOCALAPPDATA%\Android\Sdk` (`ANDROID_HOME` set, user scope).
  Packages: `platform-tools`, `emulator`, `platforms;android-34`,
  `system-images;android-34;google_apis;x86_64`.
- **AVD**: `spectra_pixel`. Needs about 4 GB of free RAM; below that it fails to boot.
- **Bundled JDK 21** at `%ProgramFiles%\Android\Android Studio\jbr` — set `JAVA_HOME` to it
  for `sdkmanager`/`avdmanager`/maestro/Gradle.

## App under test: Lanternreach (Android)

| | |
|---|---|
| App id | `app.lanternreach.game` (from `packages/shared` system `lanternreach`, `mobile.android`) |
| What it is | the game's web build wrapped by Capacitor: a WebView app |
| Build | in the game: `npm ci && npm run build && npx cap sync android && (cd android && ./gradlew assembleDebug)` |
| APK | `<game>/android/app/build/outputs/apk/debug/app-debug.apk` |

## Run locally

```cmd
emulator -avd spectra_pixel -gpu auto
adb devices                                     :: expect emulator-5554  device
adb install -r ..\lanternreach\android\app\build\outputs\apk\debug\app-debug.apk
pnpm test:mobile                                :: = maestro test -e APP_ID=app.lanternreach.game flows/lanternreach
pnpm --filter @spectra/mobile test:junit        :: JUnit into ../../allure-results
```

## Writing flows

One folder per project: `flows/<project>/*.yaml`; shared fragments in `subflows/common/`
(`launch-clear.yaml` = `launchApp` with `clearState`/`stopApp`), project fragments in
`subflows/<project>/`. What you write is what runs (no codegen). `appId: ${APP_ID}` in every
flow; tags select suites (`smoke`, `android`, `<project>`).

**Selectors (prism test-selectors, mobile part):**
- Native apps: `id:` with the same `{type}-{name}` value as the web testid (Android
  `resource-id` / Compose `testTag`, iOS `accessibilityIdentifier`, React Native `testID`).
- **WebView apps (Lanternreach):** Maestro reads the WebView through Android accessibility,
  which exposes visible text and `aria-label`, not `data-testid`. Match `text:` (a regex that
  matches the whole text, so `'Talk to Pip.*'`) or a stable `aria-label` the app gives every
  element a flow taps. Escape `?` (`'First time in Lanternreach\?'`).
- Relative selectors (`below`, `childOf`) at most one hop from an id or label; avoid `index:`.
- Find real labels with `pnpm --filter @spectra/mobile studio`.

The smoke flow: Tap to begin → first-time question → "I know the way" → Begin the day →
Day 1 of 4 → talk to Pip → whisper "Corin slips out every night" → Night 1 log shows Pip.
Pip is the whisper target, so he is hop 1 of the night log whatever the random seed does.

## Gotchas

- **Clean install asks "First time in Lanternreach?"** (since game v1.2). Flows answer it.
- **Headless software-GPU emulator is slow** — WebView + Pixi cold start can take a minute:
  `extendedWaitUntil` with 30–60 s timeouts. Prefer `-gpu auto` windowed locally.
- **Maestro + Java 24** prints a harmless restricted-method warning; use the bundled JBR 21.

## CI (the `mobile` job of `lanternreach-regression.yml`)

- Checks out the private game to `.targets/lanternreach` (`LANTERNREACH_TOKEN`,
  `persist-credentials: false`, input `ref`), Node 24 + JDK 21, builds the debug APK.
- **Needs an Enable KVM udev step** or the emulator boots with `-accel off` and hangs at
  `device offline`.
- `reactivecircus/android-emulator-runner@v2`, API 34, x86_64, `pixel_6`. **Keep `maestro test`
  on ONE line** — the action mangles backslash continuations.
- JUnit goes to `allure-results/mobile-results-lanternreach.xml` (unique per project: the report
  job merges with `merge-multiple`). Screenshots upload as `mobile-screenshots-lanternreach`; on a
  failure `--debug-output` uploads Maestro's screenshot of the stuck screen and its log as
  `maestro-debug-lanternreach`.
- Run Android alone: "Run workflow" with `suite: android`.
- **A button is one accessibility node**: its text is all its children's text joined
  ("Lanternreach Tap to begin"), and Maestro matches the whole text — use `'.*Tap to begin'`.
- Android runs on free Linux runners. **iOS needs macOS (10× minutes)**; the job is commented out.
