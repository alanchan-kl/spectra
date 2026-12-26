import { expect } from '@playwright/test';
import { engine } from '../../game';
import { Given, Then, When } from '../../fixtures';

Given('I open the game', async ({ player }) => {
  await player.open();
});

When('I tap to begin', async ({ player }) => {
  await player.title.begin();
});

Then('the title screen is shown', async ({ player }) => {
  await player.title.expectShown();
});

Given(
  'my saved game is a seed {int} game whose day has begun',
  async ({ player }, seed: number) => {
    await player.presetSave({ ...engine.newGame(seed), dayBegun: true });
  },
);

Then('the title screen is not shown', async ({ player }) => {
  await expect(player.title.startButton).toHaveCount(0);
});
