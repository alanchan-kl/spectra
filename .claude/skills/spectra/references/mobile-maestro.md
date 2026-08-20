# Mobile — Maestro, emulator, CI

Read when running mobile flows, touching the Android toolchain, writing flows, or
debugging the mobile CI job. For how mobile results reach Allure, see
[`ci-reporting.md`](ci-reporting.md).

## Local Android toolchain — PROVISIONED & VERIFIED (2026-06-12)

- **Maestro 2.6.0** at `%USERPROFILE%\maestro\bin` (on user PATH; native Windows, **no WSL**).
- **Android Studio + SDK** at `%LOCALAPPDATA%\Android\Sdk` (`ANDROID_HOME` set, user scope).
  Packages: `platform-tools`, `emulator`, `platforms;android-34`,
  `system-images;android-34;google_apis;x86_64`.
- **AVD**: `spectra_pixel`.
- **Bundled JDK 21** at `%ProgramFiles%\Android\Android Studio\jbr` — set `JAVA_HOME` to it
  for `sdkmanager`/`avdmanager`/maestro to avoid Java 24 warnings.

## App under test

Sauce Labs native **My Demo App**.

| | |
|---|---|
| APK | `packages/mobile/apps/mda-2.2.0-25.apk` (`apps/` is gitignored) |
| Android pkg | `com.saucelabs.mydemoapp.android` — the **native** app, *not* `.rn` |
| iOS bundle | `com.saucelabs.mydemo.app.ios` |
| Login | `bob@example.com` / `10203040` |

Verified Android resource-ids: menu = `menuIV`, username = `nameET`,
password = `passwordET`, login = `loginBtn`, catalog title text = `Products`.

## Run locally

```cmd
:: windowed + hardware GPU (fast, recommended)
emulator -avd spectra_pixel -gpu auto
:: headless (slow software GPU)
emulator -avd spectra_pixel -no-window -gpu swiftshader_indirect
adb devices                          :: expect emulator-5554  device
pnpm --filter @spectra/mobile test
pnpm --filter @spectra/mobile test:junit   :: writes JUnit (suite "Mobile (Android)") into ../../allure-results
```

## Writing flows

Drop a new `flows/<name>.yaml` — **what you write is what runs** (no codegen, unlike
web/API). Discover real selectors with `pnpm --filter @spectra/mobile studio`. Reuse
fragments via `runFlow: ../subflows/...` (`launch`, `login`, `open-catalog`).
`takeScreenshot` writes to `screenshots/<flow>/<name>.png`.

`login-invalid.yaml` was **DELETED** (broken negative test); the `negative`-tag
quarantine machinery is gone with it.

## Gotchas

- **Headless software-GPU emulator is slow** — cold-start catalog render can exceed 60s.
  Flows use `extendedWaitUntil`, and `products` uses a warm launch. Prefer `-gpu auto`
  windowed.
- **Maestro + Java 24** prints a harmless restricted-method warning. Use the bundled
  JBR 21 to silence it.

## CI (`reactivecircus/android-emulator-runner`)

- **Keep `maestro test` on ONE line.** The action mangles backslash line-continuations —
  the flow path resolved to a bare `\`.
- **Needs an Enable KVM udev step** or the emulator boots with `-accel off` and hangs at
  `device offline`:
  ```
  echo 'KERNEL=="kvm",...MODE="0666"...' | sudo tee /etc/udev/rules.d/99-kvm4all.rules
  # then udevadm reload + trigger
  ```
- The app isn't committed (`apps/` gitignored), so CI downloads the Sauce demo APK
  (`saucelabs/my-demo-app-android` release `2.2.0` → `mda-2.2.0-25.apk`) and `adb install`s it.
- `APP_ID=com.saucelabs.mydemoapp.android`.
- Android emulator runs on free `ubuntu-latest` (Linux, 1× minutes). **iOS needs macOS
  (10× minutes).**
- `mobile-tests.yml` is dispatch/call-only — no `pull_request` trigger.
