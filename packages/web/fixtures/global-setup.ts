import { mkdirSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { getConfig } from '@spectra/shared';

/**
 * Write Allure `environment.properties` from the resolved config, so the web report's
 * Environment widget reflects the REAL SYSTEM/ENV/URLs — single source of truth, no
 * hardcoded values. Runs once per `playwright test` invocation (web and api) via the
 * config's `globalSetup`, into the same `../../allure-results` dir the reporter uses.
 *
 * Only **web/API-relevant** keys are written here — no mobile (`Platform`/`Mobile.App`),
 * since this feeds the web report. The mobile report gets its own mobile-only environment,
 * written by the nightly's report job (`lanternreach-regression.yml`), which also appends
 * the run provenance (game ref, spectra commit, CI run). Credentials are omitted.
 */
export default function globalSetup(): void {
  const c = getConfig();
  const dir = resolve(process.cwd(), '../../allure-results');
  mkdirSync(dir, { recursive: true });

  const props = [
    `SYSTEM=${c.system}`,
    `ENV=${c.env}`,
    c.webBaseUrl && `Web.BaseURL=${c.webBaseUrl}`,
    c.apiBaseUrl && `API.BaseURL=${c.apiBaseUrl}`,
  ]
    .filter(Boolean)
    .join('\n');

  writeFileSync(resolve(dir, 'environment.properties'), props + '\n');
}
