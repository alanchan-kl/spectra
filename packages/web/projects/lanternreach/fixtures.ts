import type { Page } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { webTest } from '../../common/fixtures/base';
import { auditScreen } from '../../common/support/audit';
import { TitlePage } from './pages/title.page';

export const SAVE_KEY = 'lanternreach.save.v2';
export const PATH_KEY = 'lanternreach.path.v1';
export const JOURNAL_KEY = 'lanternreach.journal.v1';

interface LanternreachFixtures {
  /**
   * Off (default): every scenario starts on the full game, as if "I know the way" was picked
   * (the path key is written before the app loads, only when none is there, so reloads keep
   * what the scenario did). On: the guided path's own scenarios leave the key alone.
   */
  freshPath: boolean;
  /** Makes the next new game deterministic: pins `Math.random`, which only seeds new runs. */
  seed: (seed: number) => Promise<void>;
  titlePage: TitlePage;
}

export async function pinSeed(page: Page, seed: number): Promise<void> {
  await page.addInitScript((s) => {
    Math.random = () => s / 0x100000000;
  }, seed);
}

export const test = webTest.extend<LanternreachFixtures>({
  freshPath: [false, { option: true }],
  page: async ({ page, freshPath }, use) => {
    if (!freshPath)
      await page.addInitScript((key) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify({ mode: 'full', stage: 1, lastSeed: null }));
      }, PATH_KEY);
    await use(page);
  },
  audit: async ({ page }, use) => {
    // Screen-reader-only text sits off screen on purpose.
    await use((o) =>
      auditScreen(page, { ...o, ignore: ['.visually-hidden', ...(o?.ignore ?? [])] }),
    );
  },
  seed: async ({ page }, use) => {
    await use((s) => pinSeed(page, s));
  },
  titlePage: async ({ page }, use) => {
    await use(new TitlePage(page));
  },
});

export const { Given, When, Then } = createBdd(test);
