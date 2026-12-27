/**
 * Parity between the old Lanternreach e2e suite and spectra's Lanternreach scenarios.
 *
 *   pnpm parity:lanternreach
 *
 * Reads MAPPING.md (one row per old test) and fails, naming the rows, when:
 *  - an old test has no row (checked only while GAME_DIR still has its own playwright.config.ts);
 *  - a row names a scenario spectra does not have, or puts it in the wrong module folder;
 *  - spectra has a scenario no row names;
 *  - a row has no scenario yet.
 * Scenarios added in spectra (no old test behind them) have rows whose old file is `(new)`: they are
 * checked the same way but do not count towards N/T.
 * Prints `parity: N/T mapped, +A new`. Run with plain Node (24+ strips the types).
 */
import { execSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { GAME_DIR } from './game-dir.ts';

export interface Row {
  file: string;
  test: string;
  module: string;
  /** One or more spectra title paths (a test that checked several behaviours became several). */
  scenarios: string[];
}

/** A Playwright test as `--list --reporter=json` reports it: its title path and feature file. */
export interface Listed {
  title: string;
  file: string;
}

const HERE = path.dirname(fileURLToPath(import.meta.url));
const WEB = path.resolve(HERE, '../..');

export function parseMapping(md: string): Row[] {
  return md
    .split(/\r?\n/)
    .filter((l) => l.startsWith('| ') && !l.startsWith('| Old file') && !/^\| *-/.test(l))
    .map((l) => {
      const [file = '', test = '', module = '', cell = ''] = l
        .slice(1, -1)
        .split(' | ')
        .map((c) => c.trim());
      const scenarios = cell
        .split('<br>')
        .map((c) => c.trim())
        .filter(Boolean);
      return { file, test, module, scenarios };
    });
}

/** Every test of one project in a `--list --reporter=json` report, keyed by title path. */
export function listedTests(report: unknown, project: string): Listed[] {
  const out: Listed[] = [];
  type Suite = {
    title: string;
    file?: string;
    specs?: { title: string; file: string; tests: { projectName: string }[] }[];
    suites?: Suite[];
  };
  const walk = (s: Suite, trail: string[]) => {
    for (const sp of s.specs ?? [])
      if (sp.tests.some((t) => t.projectName === project))
        out.push({ title: [...trail, sp.title].join(' › '), file: sp.file });
    for (const c of s.suites ?? [])
      walk(c, c.title && !/\.(ts|js)$/.test(c.title) ? [...trail, c.title] : trail);
  };
  for (const s of (report as { suites: Suite[] }).suites) walk(s, []);
  return out;
}

export interface Parity {
  mapped: number;
  total: number;
  /** Rows for scenarios added in spectra (old file `(new)`). */
  added: number;
  problems: string[];
}

/** The old-file cell of a row for a scenario added in spectra. */
export const NEW_ROW = '(new)';

export function checkParity(rows: Row[], scenarios: Listed[], oldTests?: Listed[]): Parity {
  const problems: string[] = [];
  const byTitle = new Map(scenarios.map((s) => [s.title, s]));
  if (oldTests) {
    const have = new Set(rows.map((r) => `${r.file} | ${r.test}`));
    for (const t of oldTests)
      if (!have.has(`${t.file} | ${t.title}`))
        problems.push(`old test has no row: ${t.file} | ${t.title}`);
  }
  let mapped = 0;
  let added = 0;
  const named = new Set<string>();
  for (const r of rows) {
    if (!r.scenarios.length) {
      problems.push(`unmapped: ${r.file} | ${r.test}`);
      continue;
    }
    let ok = true;
    for (const title of r.scenarios) {
      named.add(title);
      const s = byTitle.get(title);
      if (!s) {
        problems.push(`no such scenario: ${title} (row ${r.file} | ${r.test})`);
        ok = false;
      } else if (!s.file.replaceAll('\\', '/').includes(`features/${r.module}/`)) {
        problems.push(`wrong module: ${title} is not under features/${r.module}/ (${s.file})`);
        ok = false;
      }
    }
    if (r.file === NEW_ROW) added++;
    else if (ok) mapped++;
  }
  for (const s of scenarios)
    if (!named.has(s.title)) problems.push(`scenario has no row: ${s.title}`);
  return { mapped, total: rows.length - added, added, problems };
}

function listJson(cwd: string, args: string): unknown {
  const out = execSync(`npx playwright test --list --reporter=json ${args}`, {
    cwd,
    env: { ...process.env, SYSTEM: 'lanternreach' },
    encoding: 'utf8',
    maxBuffer: 64 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'inherit'],
  });
  return JSON.parse(out.slice(out.indexOf('{')));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const rows = parseMapping(readFileSync(path.join(HERE, 'MAPPING.md'), 'utf8'));
  const scenarios = listedTests(listJson(WEB, '--project=lanternreach-390'), 'lanternreach-390');
  const oldTests = existsSync(path.join(GAME_DIR, 'playwright.config.ts'))
    ? listedTests(listJson(GAME_DIR, '--project=chromium-390'), 'chromium-390')
    : undefined;
  const { mapped, total, added, problems } = checkParity(rows, scenarios, oldTests);
  for (const p of problems) console.log(`  ${p}`);
  console.log(`parity: ${mapped}/${total} mapped, +${added} new`);
  process.exitCode = problems.length ? 1 : 0;
}
