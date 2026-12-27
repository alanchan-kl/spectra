/**
 * The report site's dashboard. Each project's publish updates its own entry in projects.json and
 * re-renders index.html, so projects publish independently and never overwrite each other.
 *
 *   node scripts/pages/dashboard.mjs update --site <dir> --project <p> --platform <web|mobile>
 *        --ref <app ref> --commit <app sha> --run-url <CI run URL>
 *
 * Reads <site>/<p>/<platform>/widgets/summary.json (Allure), writes <site>/projects.json,
 * <site>/index.html, <site>/.nojekyll and the redirects that keep old links working.
 * Plain Node, no dependencies.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

/** Old addresses (from before per-project folders) and where they now live. */
const LEGACY = { web: 'lanternreach/web/', mobile: 'lanternreach/mobile/' };

/** @param {{failed:number,broken:number,total:number}|undefined} s */
export function statusOf(s) {
  if (!s || !s.total) return 'empty';
  return s.failed + s.broken > 0 ? 'failed' : 'passed';
}

/**
 * Returns a new data object with one platform of one project updated; everything else is kept.
 * @param {{projects: Record<string, any>}} data
 * @param {{project:string, platform:string, statistic?:any, finishedAt:string, ref:string,
 *          commit:string, runUrl:string}} u
 */
export function updateProject(data, u) {
  const projects = { ...(data?.projects ?? {}) };
  const current = projects[u.project] ?? { platforms: {} };
  projects[u.project] = {
    ...current,
    platforms: {
      ...current.platforms,
      [u.platform]: {
        status: statusOf(u.statistic),
        counts: u.statistic ?? null,
        finishedAt: u.finishedAt,
        ref: u.ref,
        commit: u.commit,
        runUrl: u.runUrl,
      },
    },
  };
  return { ...data, projects };
}

const esc = (v) =>
  String(v ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

const LABEL = { web: 'Web', mobile: 'Android' };
const MARK = { passed: '✓ passed', failed: '✗ failed', empty: 'no results' };

function counts(c) {
  if (!c) return 'no results';
  const parts = [`${c.passed} passed`];
  if (c.failed) parts.push(`${c.failed} failed`);
  if (c.broken) parts.push(`${c.broken} broken`);
  if (c.skipped) parts.push(`${c.skipped} skipped`);
  return `${parts.join(' · ')} of ${c.total}`;
}

function platformRow(project, platform, p) {
  return `<li class="row ${esc(p.status)}">
      <a class="name" href="./${esc(project)}/${esc(platform)}/">${esc(LABEL[platform] ?? platform)}</a>
      <span class="status">${esc(MARK[p.status] ?? p.status)}</span>
      <span class="counts">${esc(counts(p.counts))}</span>
      <span class="meta">
        <time datetime="${esc(p.finishedAt)}">${esc(p.finishedAt)}</time>
        · ${esc(p.ref)} <code>${esc(String(p.commit ?? '').slice(0, 7))}</code>
        · <a href="${esc(p.runUrl)}">CI run</a>
      </span>
    </li>`;
}

/** @param {{projects: Record<string, any>}} data */
export function renderDashboard(data) {
  const names = Object.keys(data?.projects ?? {}).sort();
  const cards = names
    .map((name) => {
      const platforms = data.projects[name].platforms ?? {};
      const states = Object.values(platforms).map((p) => p.status);
      const overall = states.includes('failed')
        ? 'failed'
        : states.includes('passed')
          ? 'passed'
          : 'empty';
      const rows = Object.keys(platforms)
        .sort()
        .map((pl) => platformRow(name, pl, platforms[pl]))
        .join('\n');
      return `<section class="card ${overall}">
    <h2>${esc(name)}</h2>
    <ul>
${rows}
    </ul>
  </section>`;
    })
    .join('\n');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>Spectra reports</title>
<style>
  :root { color-scheme: light dark; --bg: light-dark(#ffffff, #0d1117); --ink: light-dark(#101418, #e6edf3);
          --soft: light-dark(#5b6672, #8b949e); --line: light-dark(#d9dee3, #30363d); --card: light-dark(#f6f8fa, #161b22);
          --ok: light-dark(#1a7f37, #3fb950); --bad: light-dark(#cf222e, #f85149); }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--ink); font: 16px/1.5 system-ui, sans-serif; }
  main { max-width: 980px; margin: 0 auto; padding: 32px 16px; }
  h1 { margin: 0 0 4px; font-size: 1.8rem; }
  p.sub { margin: 0 0 24px; color: var(--soft); }
  .card { background: var(--card); border: 1px solid var(--line); border-left: 6px solid var(--line);
          border-radius: 12px; padding: 16px 20px; margin-bottom: 16px; }
  .card.passed { border-left-color: var(--ok); } .card.failed { border-left-color: var(--bad); }
  h2 { margin: 0 0 8px; font-size: 1.25rem; }
  ul { list-style: none; margin: 0; padding: 0; }
  .row { display: flex; flex-wrap: wrap; gap: 4px 14px; align-items: baseline; padding: 8px 0;
         border-top: 1px solid var(--line); }
  .name { font-weight: 700; min-width: 80px; color: var(--ink); }
  .status { font-weight: 700; } .passed .status { color: var(--ok); } .failed .status { color: var(--bad); }
  .meta, .counts { color: var(--soft); font-size: .92rem; } .meta a { color: inherit; }
</style>
</head>
<body>
<main>
  <h1>Spectra reports</h1>
  <p class="sub">Latest run of each project. Open a platform for its full Allure report.</p>
${cards || '  <p>No reports published yet.</p>'}
</main>
<script>
  for (const t of document.querySelectorAll('time[datetime]')) {
    const d = new Date(t.dateTime);
    if (!isNaN(d)) t.textContent = d.toLocaleString(undefined, { dateStyle: 'medium', timeStyle: 'short' });
  }
</script>
</body>
</html>
`;
}

/** A page that sends an old link to its new address. */
export function redirectPage(target) {
  const t = esc(target);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta http-equiv="refresh" content="0; url=${t}" />
<title>Moved</title>
</head>
<body><p>This report moved to <a href="${t}">${t}</a>.</p></body>
</html>
`;
}

function args(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++)
    if (argv[i].startsWith('--')) out[argv[i].slice(2)] = argv[i + 1] ?? '';
  return out;
}

function readJson(file) {
  try {
    return JSON.parse(readFileSync(file, 'utf8'));
  } catch {
    return undefined;
  }
}

/** The `update` command: one platform of one project, then the dashboard and redirects. */
export function update({ site, project, platform, ref, commit, runUrl, finishedAt }) {
  if (!site || !project || !platform)
    throw new Error('update needs --site, --project and --platform');
  const summary = readJson(path.join(site, project, platform, 'widgets', 'summary.json'));
  const data = updateProject(readJson(path.join(site, 'projects.json')) ?? { projects: {} }, {
    project,
    platform,
    statistic: summary?.statistic,
    finishedAt: finishedAt ?? new Date().toISOString(),
    ref,
    commit,
    runUrl,
  });
  writeFileSync(path.join(site, 'projects.json'), JSON.stringify(data, null, 2) + '\n');
  writeFileSync(path.join(site, 'index.html'), renderDashboard(data));
  writeFileSync(path.join(site, '.nojekyll'), '');
  for (const [old, target] of Object.entries(LEGACY)) {
    if (!existsSync(path.join(site, target))) continue;
    mkdirSync(path.join(site, old), { recursive: true });
    writeFileSync(path.join(site, old, 'index.html'), redirectPage(`../${target}`));
  }
  return data;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [command, ...rest] = process.argv.slice(2);
  if (command !== 'update') {
    console.error('usage: dashboard.mjs update --site <dir> --project <p> --platform <pl> ...');
    process.exit(2);
  }
  const a = args(rest);
  const data = update({ ...a, runUrl: a['run-url'] });
  const entry = data.projects[a.project].platforms[a.platform];
  console.log(`${a.project}/${a.platform}: ${entry.status} (${counts(entry.counts)})`);
}
