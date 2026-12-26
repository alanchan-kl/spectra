import { expect } from '@playwright/test';
import { store } from '../../game';
import { Given, Then } from '../../fixtures';
import { scenario, viaJson } from '../../support/plans';
import { SAVE_KEY } from '../../support/player';

const day2 = () => viaJson(scenario('truth').plan.afterContinue[0]);

/** Saves that must never crash the game, by what is wrong with them. */
const DAMAGED: Record<string, () => string> = {
  'not JSON at all': () => '{oops',
  'an old save version': () => JSON.stringify({ version: 0, day: 1 }),
  'valid JSON, wrong shape': () => JSON.stringify({ hello: 'world' }),
  // `lastNight: undefined` is dropped by JSON: a night phase with no log to show.
  'a night with no night log': () =>
    JSON.stringify({ ...day2(), phase: 'night', lastNight: undefined }),
  'a doubt value out of range': () => JSON.stringify({ ...day2(), doubt: 900 }),
};

Given('my save is {}', async ({ player }, problem: string) => {
  const raw = DAMAGED[problem];
  if (!raw) throw new Error(`no damaged save called "${problem}"`);
  await player.openTitle();
  await player.setStorage(SAVE_KEY, raw());
});

Given('I have a save from the first version of the game', async ({ player }) => {
  await player.openTitle();
  await player.setStorage(store.OLD_SAVE_KEY, JSON.stringify({ version: 1, day: 2, phase: 'day' }));
});

Then('the title shows a save notice', async ({ player }) => {
  await expect(player.title.screen).toBeVisible();
  await expect(player.title.saveNotice).toBeVisible();
});

Then('the title shows the notice that the town has changed', async ({ player }) => {
  await expect(player.title.screen).toBeVisible();
  await expect(player.title.saveNotice).toHaveText(store.TOWN_CHANGED_NOTICE);
});

Then('neither the old nor the new save is kept', async ({ player }) => {
  expect(await player.storage(store.OLD_SAVE_KEY)).toBeNull();
  expect(await player.storage(SAVE_KEY)).toBeNull();
});

Then('no save notice is shown', async ({ player }) => {
  await expect(player.title.saveNotice).toHaveCount(0);
});
