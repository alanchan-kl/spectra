/**
 * Playing a game the way a scripted run says (start, play a day, whisper, continue, play to the
 * ending), and checking the meters and the save against the engine.
 */
import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { engine, store } from '../game';
import { scenario, viaJson } from '../support/plans';
import { SAVE_KEY } from '../support/player';

When('the engine replays the {string} run', async ({ player }, name: string) => {
  player.plan = scenario(name).plan;
});

Then('it ends in {string} after {int} day(s)', async ({ player }, ending: string, days: number) => {
  expect(player.run.final.ending).toBe(ending);
  expect(player.run.steps).toHaveLength(days);
});

Then("the save is the engine's new game for seed {int}", async ({ player }, seed: number) => {
  expect(await player.readSave()).toEqual(viaJson(engine.newGame(seed)));
});

Then('no further day is offered', async ({ player }) => {
  await expect(player.day.screen).toHaveCount(0);
});

Then("the meters show the engine's doubt with suspicion 5\\/5", async ({ player }) => {
  await player.day.expectMeters({
    doubt: player.run.final.doubt,
    suspicion: 5,
  });
});

Then('the run ended before day 4', async ({ player }) => {
  expect(player.run.final.day).toBeLessThan(4);
});

Then('the save is on the night phase', async ({ player }) => {
  expect((await player.readSave()).phase).toBe('night');
});

When("I play the run to its ending, watching each night's first hop", async ({ player }) => {
  // The night log is live: the engine's first hop of each night shows up before Continue.
  for (const [i, step] of player.run.steps.entries()) {
    await player.playDay(step);
    const first = player.run.afterWhisper[i]!.lastNight!.hops[0]!;
    await expect(player.night.hop(first.to)).toBeVisible();
    await player.night.continue();
  }
  await expect(player.ending.screen).toBeVisible();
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

Then('both meters are empty', async ({ player }) => {
  await player.day.expectMeters({ doubt: 0, suspicion: 0 });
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

When('I whisper as the run says on day {int}', async ({ player }, day: number) => {
  await player.whisper(player.run.steps[day - 1]!);
});

Given('I have whispered as the run says on day {int}', async ({ player }, day: number) => {
  await player.whisper(player.run.steps[day - 1]!);
});

When('I play the run to its ending, keeping a record of each night', async ({ player }) => {
  player.recordNights = true;
  await player.playToEnding();
});

When("I play the run to its ending, checking each night's layout", async ({ player }) => {
  for (const step of player.run.steps) {
    await player.playDay(step);
    await player.layout.check(`night ${step.day}`, {
      onScreen: { 'continue button': player.night.continueButton },
    });
    await player.night.continue();
  }
  await expect(player.ending.screen).toBeVisible();
});

Then('neither the old nor the new save is kept', async ({ player }) => {
  expect(await player.storage(store.OLD_SAVE_KEY)).toBeNull();
  expect(await player.storage(SAVE_KEY)).toBeNull();
});

Given('I have finished day {int} as the run says', async ({ player }, day: number) => {
  await player.whisper(player.run.steps[day - 1]!);
  await player.night.continue();
});
