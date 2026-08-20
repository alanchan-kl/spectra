# Performance — k6, Docker, Grafana

Read when running load tests, touching `packages/performance`, or wiring the
Grafana/InfluxDB stack. **k6 runs in Docker — no native install needed.**

## Prerequisite

**Docker Desktop** (engine 29.5.3) — on the **Machine** PATH at
`C:\Program Files\Docker\Docker\resources\bin` (that dir also holds
`docker-credential-desktop`). Runs the perf stack + containerized k6.

k6 **v2 runs as a container** (`grafana/k6` image) via the compose `k6` service
(profile `k6`). Native `winget install k6` still works if preferred.

## Scenarios and scripts

Scenarios: `smoke` / `load` / `stress` / `breakpoint` / `soak` in `src/scenarios/`.
`thresholds.ts` gates pass/fail. Run via `pnpm --filter @spectra/performance <script>`
(handles cwd):

| Script | What it does |
|---|---|
| `docker:inspect` | `k6 inspect` — validates options/stages, **0 requests**. Lightest possible check. |
| `docker:smoke` | 1 VU / 1 iteration, 1 request. Lightest *real* run. |
| `docker:load` | Load scenario |
| `docker:load:influx` | Load, streaming metrics to InfluxDB |
| `docker:load:mock` | Load against the bundled mock → InfluxDB |
| `docker:report` | Load vs mock, writing an offline report |

- Influx output targets `http://influxdb:8086` (**peer container, not localhost**).
- **Heavy scenarios** (load/stress/breakpoint/soak) define an `options.scenarios` block,
  so k6 **ignores** `--vus`/`--iterations`. Only **soak** honors `-e DURATION` (e.g. `-e DURATION=3m`).

## Targets

`apiBaseUrl()` in `src/config.ts` honors `-e BASE_URL=...`, which **wins over SYSTEM/ENV**.

**NEVER load-test public demos.** Use your own target or the bundled mock: `mockapi`
(nginx, `mock/default.conf`) serves `/posts` and `/posts/1`. `k6` has
`depends_on: mockapi`, so `BASE_URL=http://mockapi` runs auto-start the mock.

## Grafana report — auto-provisioned, NO import

```bash
pnpm --filter @spectra/performance grafana:up
# run any *:influx or *:mock script, then open:
# http://localhost:3000/d/k6-perf
pnpm --filter @spectra/performance grafana:down
```

Datasource uid `influxdb_k6` + dashboard `k6.json`, both under `grafana/provisioning/`.
Grafana storage is **ephemeral** (no volume) → after editing provisioning, run
`docker compose up -d --force-recreate grafana` to reload it.

## Offline report (no Grafana)

Every scenario calls `makeHandleSummary('<name>')` (`src/lib/summary.ts`). The `k6`
service `entrypoint` wraps k6 with `scripts/k6-report-entrypoint.sh`, which for `run`
pre-creates `reports/<scenario>-<UTC-ts>/` and exports `REPORT_DIR` (k6 can't mkdir at
summary time) → each run writes `report.{json,html}` into its own folder (gitignored).
`inspect` / `version` pass through with no folder created.

HTML/text come from the k6-reporter + k6-summary jslib via **remote URL imports**, so
the container needs internet. `summary.ts` is `@ts-nocheck`; the `.sh` is forced to LF
via `.gitattributes`.

## Gotchas

- **Docker stale PATH** — Docker is on the **Machine** PATH, so a VS Code opened *before*
  install won't see it. Fully **quit & reopen** VS Code (not "Reload Window"), or prepend
  `C:\Program Files\Docker\Docker\resources\bin` to PATH. Invoking `docker.exe` by full
  path while PATH is stale fails on `docker-credential-desktop` (same bin dir) → prepend
  that dir to PATH.
- **k6 v2 loader doesn't auto-append extensions** — local imports in scenarios MUST be
  explicit `.ts` (e.g. `from '../lib/journey.ts'`). `performance/tsconfig.json` sets
  `allowImportingTsExtensions`. k6 v2 only has `extended` / `base` compat modes (no
  `experimental_enhanced`).
- **Grafana dashboard 2587 import is flaky** — panels silently don't bind to the
  datasource. Use the auto-provisioned `/d/k6-perf` instead.

## Verified (2026-06-12)

k6 confirmed **running via Docker**: `docker:inspect` dry-run + `docker:smoke` green;
load 20 VUs / 2 min = 3620 requests, p95 0.38 ms, 0% failures, streamed to InfluxDB;
Grafana dashboard live at `/d/k6-perf`.
