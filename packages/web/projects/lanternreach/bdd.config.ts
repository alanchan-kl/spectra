import type { PlaywrightTestConfig, Project } from '@playwright/test';
import { defineBddConfig } from 'playwright-bdd';
import { GAME_DIR, assertGameDir } from './game-dir';

/** Lanternreach's phone sizes: the two the game was designed and tested at. */
const SIZES = [
  { name: 'lanternreach-390', viewport: { width: 390, height: 844 } },
  { name: 'lanternreach-360', viewport: { width: 360, height: 640 } },
];

/** The Playwright projects for Lanternreach, added only when `SYSTEM=lanternreach`. */
export function lanternreachProjects(baseURL: string | undefined): Project[] {
  assertGameDir();
  const testDir = defineBddConfig({
    outputDir: '.features-gen/lanternreach',
    features: 'projects/lanternreach/features/**/*.feature',
    steps: [
      'common/steps/**/*.ts',
      'projects/lanternreach/steps/**/*.ts',
      'projects/lanternreach/fixtures.ts',
    ],
  });
  return SIZES.map(({ name, viewport }) => ({
    name,
    testDir,
    // Screenshot scenarios are reviewed at the main size only (the old suite skipped them at 360).
    grepInvert: name === 'lanternreach-390' ? undefined : /@only-390/,
    // The game's own suite allowed 60 s: real-speed days on software WebGL are slow.
    timeout: 60_000,
    // As the game's own suite: one retry on CI, where software WebGL on shared runners can blip.
    retries: process.env.CI ? 1 : 0,
    expect: { timeout: 10_000 },
    use: { baseURL, viewport, hasTouch: true, trace: 'retain-on-failure' },
  }));
}

/** Serves the built game (`npm run build` in GAME_DIR first) on the preview port. */
export function lanternreachWebServer(
  baseURL: string | undefined,
): PlaywrightTestConfig['webServer'] {
  if (!baseURL?.startsWith('http://localhost')) return undefined; // prod runs against the live site
  return {
    command: 'npm run preview',
    cwd: GAME_DIR,
    url: baseURL,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  };
}
