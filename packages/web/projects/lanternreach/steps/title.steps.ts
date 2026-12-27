/**
 * The begin screen, the title, the first-time question, How to play (and its sound switch),
 * the menu, and the notices about damaged or old saves.
 */
import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { store } from '../game';
import { POINTER, replay } from '../support/plans';
import { SOUND_KEY } from '../support/player';

type Choice = 'Show me around' | 'I know the way';

async function choose(player: import('../../support/player').Player, choice: Choice) {
  if (choice === 'Show me around') player.plan = replay(player.seed ?? 1, POINTER, 1);
  await player.open();
  await player.title.begin();
  await player.title.choosePath(choice);
  await expect(player.day.screen).toBeVisible();
}

Given('I have opened the title', async ({ player }) => {
  await player.openTitle();
});

When('I start over from the menu', async ({ player }) => {
  await player.menu.open();
  await player.menu.startOver();
  await expect(player.title.screen).toBeVisible();
});

Given('I open the game', async ({ player }) => {
  await player.open();
});

When('I tap to begin', async ({ player }) => {
  await player.title.begin();
});

Then('the title screen is shown', async ({ player }) => {
  await player.title.expectShown();
});

Then('the title screen is not shown', async ({ player }) => {
  await expect(player.title.startButton).toHaveCount(0);
});

When('I choose {string} on first launch', async ({ player }, choice: Choice) => {
  await choose(player, choice);
});

Given('I chose {string} on first launch', async ({ player }, choice: Choice) => {
  await choose(player, choice);
});

Then('the first-time question is not shown', async ({ player }) => {
  await expect(player.title.firstTime).toHaveCount(0);
});

When(
  'I switch the menu path from {string} to {string}',
  async ({ player }, from: string, to: string) => {
    await player.menu.open();
    await player.menu.switchPath(from, to);
  },
);

Given(
  'I switched the menu path from {string} to {string}',
  async ({ player }, from: string, to: string) => {
    await player.menu.open();
    await player.menu.switchPath(from, to);
    await player.menu.close();
  },
);

When('I close the menu', async ({ player }) => {
  await player.menu.close();
});

When('I open the title', async ({ player }) => {
  await player.openTitle();
});

Then('the How to play sheet is shown', async ({ player }) => {
  await expect(player.title.howToPlay).toBeVisible();
});

Then('the first-time question is shown', async ({ player }) => {
  await expect(player.title.firstTime).toBeVisible();
});

When('I open the menu', async ({ player }) => {
  await player.menu.open();
});

When('I open How to play', async ({ player }) => {
  await player.title.openHowToPlay();
});

Given('I have opened How to play', async ({ player }) => {
  await player.title.openHowToPlay();
});

When('I turn the sound off', async ({ player }) => {
  await player.title.soundToggle.click();
});

Given('I have turned the sound off', async ({ player }) => {
  await player.title.soundToggle.click();
  await expect(player.title.soundToggle).toHaveText(/Off/);
});

Then('the sound switch reads {string} and is pressed', async ({ player }, label: string) => {
  await expect(player.title.soundToggle).toHaveText(new RegExp(label));
  await expect(player.title.soundToggle).toHaveAttribute('aria-pressed', 'true');
});

Then('the sound switch reads {string} and is not pressed', async ({ player }, label: string) => {
  await expect(player.title.soundToggle).toHaveText(new RegExp(label));
  await expect(player.title.soundToggle).toHaveAttribute('aria-pressed', 'false');
});

Then('the sound switch is at least {int}px tall', async ({ player }, min: number) => {
  const box = await player.title.soundToggle.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(min);
});

Then('the sound choice is saved as {string}', async ({ player }, value: string) => {
  expect(await player.storage(SOUND_KEY)).toBe(value);
});

Then('the title shows a save notice', async ({ player }) => {
  await expect(player.title.screen).toBeVisible();
  await expect(player.title.saveNotice).toBeVisible();
});

Then('the title shows the notice that the town has changed', async ({ player }) => {
  await expect(player.title.screen).toBeVisible();
  await expect(player.title.saveNotice).toHaveText(store.TOWN_CHANGED_NOTICE);
});

Then('no save notice is shown', async ({ player }) => {
  await expect(player.title.saveNotice).toHaveCount(0);
});
