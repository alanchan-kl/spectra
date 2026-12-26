import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { scenario, viaJson } from '../support/plans';
import { SAVE_KEY } from '../support/player';

// Steps shared by every Lanternreach module: choosing a run, playing it, the meters and the save.

Given('I prefer reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

Given('I am following the {string} run', async ({ player }, name: string) => {
  const sc = scenario(name);
  player.plan = sc.plan;
  player.seed = sc.seed;
});

Given('I have opened the title', async ({ player }) => {
  await player.openTitle();
});

Given('I have started a new game', async ({ player }) => {
  await player.startRun();
});

When('I start a new game', async ({ player }) => {
  await player.startRun();
});

When('I start a new game from the title', async ({ player }) => {
  await player.title.startGame();
  await expect(player.day.screen).toBeVisible();
});

When('I return to the game', async ({ player }) => {
  await player.returnToGame();
});

Given('I have returned to the game', async ({ player }) => {
  await player.returnToGame();
});

When('I play day {int} up to its night', async ({ player }, day: number) => {
  await player.playDay(player.run.steps[day - 1]!);
});

Given('I have played day {int} up to its night', async ({ player }, day: number) => {
  await player.playDay(player.run.steps[day - 1]!);
});

Given('I have played day {int}', async ({ player }, day: number) => {
  await player.playDay(player.run.steps[day - 1]!);
  await player.night.continue();
  await player.day.expectDay(day + 1);
});

When('I continue from the night', async ({ player }) => {
  await player.night.continue();
});

When('I play the run to its ending', async ({ player }) => {
  await player.playToEnding();
});

Given('I have played the run to its ending', async ({ player }) => {
  await player.playToEnding();
});

When('I start over from the menu', async ({ player }) => {
  await player.menu.open();
  await player.menu.startOver();
  await expect(player.title.screen).toBeVisible();
});

Then('the day screen is shown', async ({ player }) => {
  await expect(player.day.screen).toBeVisible();
});

Then('I am on day {int} of {int}', async ({ player }, day: number, of: number) => {
  await player.day.expectDay(day, of);
});

When('I begin the day', async ({ player }) => {
  await player.day.beginTheDay();
});

Given('I have begun the day', async ({ player }) => {
  await player.day.beginTheDay();
});

Then('the ending screen is shown', async ({ player }) => {
  await expect(player.ending.screen).toBeVisible();
});

Then('both meters are empty', async ({ player }) => {
  await player.day.expectMeters({ doubt: 0, suspicion: 0 });
});

Then('the ending is {string}', async ({ player }, ending: string) => {
  await expect(player.ending.screen).toHaveAttribute('data-ending', ending);
});

Then("the meters show the engine's state after day {int}", async ({ player }, day: number) => {
  await player.day.expectMeters(player.run.afterContinue[day - 1]!);
});

Then(
  "the meters show the engine's state after day {int}'s night",
  async ({ player }, day: number) => {
    await player.day.expectMeters(player.run.afterWhisper[day - 1]!.lastNight!.after);
  },
);

Then("the meters show the engine's final state", async ({ player }) => {
  await player.day.expectMeters(player.run.final);
});

Then('the save is on the day phase', async ({ player }) => {
  expect((await player.readSave()).phase).toBe('day');
});

Then("the save matches the engine after day {int}'s whisper", async ({ player }, day: number) => {
  expect(await player.readSave()).toEqual(viaJson(player.run.afterWhisper[day - 1]));
});

Then('the save matches the engine after day {int}', async ({ player }, day: number) => {
  expect(await player.readSave()).toEqual(viaJson(player.run.afterContinue[day - 1]));
});

Then("the save matches the engine's final state", async ({ player }) => {
  expect(await player.readSave()).toEqual(viaJson(player.run.final));
});

Then('the save holds {int} whisper(s)', async ({ player }, n: number) => {
  expect((await player.readSave()).history).toHaveLength(n);
});

Then('no save is kept', async ({ player }) => {
  expect(await player.storage(SAVE_KEY)).toBeNull();
});

Then("the night screen shows day {int}'s completed log", async ({ player }, day: number) => {
  await expect(player.night.screen).toBeVisible();
  await expect(player.day.screen).toHaveCount(0);
  await expect(player.night.hops).toHaveCount(
    player.run.afterWhisper[day - 1]!.lastNight!.hops.length,
  );
});
