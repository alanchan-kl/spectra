import { defineConfig, type Project } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { getConfig } from '@spectra/shared';
import { lanternreachProjects, lanternreachWebServer } from './projects/lanternreach/bdd.config';

const config = getConfig();

/**
 * Playwright projects are built from the active system (`SYSTEM`) and its layers:
 *  - `framework` : spectra's own checks of its common code (always; no browser)
 *  - `api`       : the API demo (systems with the `api` layer)
 *  - per-project web suites are added by the project's own config module, only when its system
 *    is active, so spectra's default checks never need a project's private code.
 *
 * Each BDD project sees `common/steps/**` plus its own steps, never another project's.
 */
const projects: Project[] = [
  {
    name: 'framework',
    testDir: './framework',
    testMatch: '**/*.test.ts',
    metadata: { reportName: 'Spectra self-checks' },
  },
];

if (config.layers.includes('api')) {
  projects.push({
    name: 'api',
    testDir: defineBddConfig({
      outputDir: '.features-gen/demo-api',
      features: 'projects/demo-api/features/**/*.feature',
      steps: [
        'common/steps/**/*.ts',
        'projects/demo-api/steps/**/*.ts',
        'projects/demo-api/fixtures.ts',
      ],
    }),
    use: {
      baseURL: config.apiBaseUrl,
      // Trace the API request/response on failure (no browser) — viewable in the report.
      trace: 'retain-on-failure',
    },
  });
}

const lanternreach = config.system === 'lanternreach';
if (lanternreach) projects.push(...lanternreachProjects(config.webBaseUrl));

export default defineConfig({
  forbidOnly: !!process.env.CI,
  retries: config.retries,
  timeout: config.timeout,
  // Writes allure-results/environment.properties from getConfig() (Environment widget).
  globalSetup: './fixtures/global-setup.ts',
  reporter: [
    ['list'],
    ['allure-playwright', { resultsDir: '../../allure-results' }],
    // Native Playwright report — self-contained (embeds traces/screenshots) so it can be
    // archived as a CI artifact and reopened later to trace back a run. View locally with
    // `pnpm --filter @spectra/web exec playwright show-report`.
    ['html', { open: 'never', outputFolder: 'playwright-report' }],
  ],
  projects,
  webServer: lanternreach ? lanternreachWebServer(config.webBaseUrl) : undefined,
  // Lanternreach draws its town with software WebGL in every browser: more than 4 at once starves
  // the machine (the game's own suite used the same caps).
  workers: process.env.CI ? 2 : lanternreach ? 4 : undefined,
});
