# Per-project reports on one Pages site

**Status:** proposed 2026-12-27. Owner picked option A (one folder per project on a reports branch).

## Why

Spectra is the test framework for all of the owner's projects. Today the nightly publishes the
whole Pages site (`/`, `/web/`, `/mobile/`) for Lanternreach alone, so a second project's nightly
would wipe the first project's reports. The owner wants to view reports **by project**.

## Goals

- One site, one folder per project and platform: `/<project>/web/`, `/<project>/mobile/`.
- A dashboard at `/`: one card per project with its status, pass/fail counts per platform, the
  last run's time, the app commit tested, and links to the reports and the CI run.
- Projects publish independently (own schedules, own workflows) and never overwrite each other.
- Old links keep working: `/web/` and `/mobile/` forward to `/lanternreach/web/` and `/mobile/`.

Non-goals: a server or database; keeping every old report (Allure's own history carries the
trend); the API and k6 demos (still run by hand, not published).

## Approaches (decided)

- **A. A `gh-pages` branch with one folder per project** — picked. Each run updates only its
  own folders and the dashboard data, so projects stay independent.
- B. One nightly for every project — rejected: one shared schedule, a slow project delays all.
- C. Each run re-downloads the others' reports from the live site — rejected: fragile, one bad
  download wipes another project.

## Design

```
gh-pages branch (Pages: "Deploy from a branch" → gh-pages, root)
  index.html            dashboard, generated from projects.json
  projects.json         one entry per project: platforms → {status, counts, finishedAt,
                        ref, commit, runUrl}
  .nojekyll
  lanternreach/web/     Allure report (its history/ inside: trends keep growing)
  lanternreach/mobile/
  web/index.html        redirect → lanternreach/web/   (old links)
  mobile/index.html     redirect → lanternreach/mobile/
```

- **Publishing** is a reusable composite action, `.github/actions/publish-report` (inputs:
  project, platform, results dir, app ref and commit). It checks out `gh-pages`, seeds Allure
  history from that platform's folder (local files, no download), generates the report into
  `<project>/<platform>/`, reads Allure's `widgets/summary.json` into the project's entry in
  `projects.json`, regenerates `index.html`, and pushes.
- **No branch growth:** each publish force-pushes a single fresh commit holding the whole
  current site, so the branch never accumulates old reports. All publishes share one
  concurrency group (`pages-publish`), so two projects never push at once.
- **Every suite run publishes its own platform.** A `suite: web` run updates
  `lanternreach/web/` and leaves `lanternreach/mobile/` as it was, so the "only all publishes"
  limit goes away.
- **The run still turns red** when a suite failed, after publishing, as today.
- **Dashboard generator:** `scripts/pages/dashboard.mjs` (plain Node, no dependencies), with
  `node --test` tests: updating an entry from a summary, status rules (failed or broken > 0 →
  red), the generated page holding every project and link, and values escaped.
- **Permissions:** the publish job gets `contents: write` (to push `gh-pages`) and nothing else.
  The `pages: write` and `id-token: write` permissions and the deploy-pages steps go away.
- **Adding a project:** its workflow calls `publish-report` once per platform. Nothing else
  changes.

## Owner steps

1. After the first publish creates `gh-pages`: Settings → Pages → Source: **Deploy from a
   branch**, branch `gh-pages`, folder `/ (root)`.

## Left to the builder

The dashboard's look (plain, readable, works on a phone); the exact `projects.json` fields
beyond those listed; the commit message of each publish.
