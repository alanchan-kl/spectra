import { createBdd } from 'playwright-bdd';
import { webTest } from '../../common/fixtures/base';
import { auditScreen } from '../../common/support/audit';
import { Player } from './support/player';

interface LanternreachFixtures {
  /** The player's session: screens, the run being followed, cross-screen flows. */
  player: Player;
}

export const test = webTest.extend<LanternreachFixtures>({
  player: async ({ page }, use) => {
    await use(new Player(page));
  },
  audit: async ({ page }, use) => {
    // Screen-reader-only text sits off screen on purpose.
    await use((o) =>
      auditScreen(page, { ...o, ignore: ['.visually-hidden', ...(o?.ignore ?? [])] }),
    );
  },
});

export const { Given, When, Then } = createBdd(test);
