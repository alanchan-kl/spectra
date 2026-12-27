/**
 * The day screen: the morning card, beginning the day, the stroll, and where people stand.
 */
import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { copy, engine } from '../game';
import { expectTargetsAt, recordStroll, strollRecord } from '../support/stage';

Then(
  'the morning card shows the {string} event for day {int}',
  async ({ player }, event: keyof typeof copy.EVENT_COPY, day: number) => {
    const card = player.day.eventCard;
    await expect(card).toHaveAttribute('data-event', event);
    await expect(card).toContainText(`Day ${day}`);
    await expect(card).toContainText(copy.EVENT_COPY[event].title);
    await expect(card).toContainText(copy.EVENT_COPY[event].line);
  },
);

Then('the morning card shows the {string} event', async ({ player }, event: string) => {
  await expect(player.day.eventCard).toHaveAttribute('data-event', event);
});

Then('the morning card does not mention {string}', async ({ player }, text: string) => {
  await expect(player.day.eventCard).not.toContainText(text);
});

Then('the morning card is shown', async ({ player }) => {
  await expect(player.day.eventCard).toBeVisible();
});

Then('the morning card is gone', async ({ player }) => {
  await expect(player.day.eventCard).toHaveCount(0);
});

Then('the save says the day has not begun', async ({ player }) => {
  expect((await player.readSave()).dayBegun).toBe(false);
});

Then('the save says the day has begun', async ({ player }) => {
  expect((await player.readSave()).dayBegun).toBe(true);
});

Then('the save says the last day is {int}', async ({ player }, day: number) => {
  expect((await player.readSave()).lastDay).toBe(day);
});

Then('the town has been drawn with nobody walking', async ({ player }) => {
  await player.day.waitForTown();
  await expect(player.day.world).toHaveAttribute('data-stroll', 'done');
});

Given('I am watching who can be tapped during the stroll', async ({ player }) => {
  await recordStroll(player.day);
});

When('I begin the day without waiting', async ({ player }) => {
  await player.day.tapBeginDay();
});

Then('people walk to their spots', async ({ player }) => {
  await expect(player.day.world).toHaveAttribute('data-stroll', 'walking');
});

Then('once the stroll is over, nobody could be tapped while walking', async ({ player }) => {
  await player.day.waitForStroll();
  const rec = await strollRecord(player.day);
  expect(rec.walked).toBe(true);
  expect(rec.targetsWhileWalking, 'buttons while people walk').toBe(0);
});

Then('nobody walks to their spot', async ({ player }) => {
  await expect(player.day.world).toHaveAttribute('data-stroll', 'done', {
    timeout: 400,
  });
});

Then(
  'every tap target sits where its person stands on day {int}',
  async ({ player }, day: number) => {
    await expectTargetsAt(player.day, {
      seed: player.seed!,
      day,
      dayBegun: true,
      present: [...engine.TOWNSFOLK],
    });
  },
);

Then('nobody walked', async ({ player }) => {
  expect((await strollRecord(player.day)).walked, 'nobody walked').toBe(false);
});

Then('the day screen is gone', async ({ player }) => {
  await expect(player.day.screen).toHaveCount(0);
});

Then('there is no whisper button', async ({ player }) => {
  await expect(player.day.whisperButton).toHaveCount(0);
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

/** Begins the day once the town is drawn, then holds the game clock (night animation, effects). */
Given('I have begun the day and the clock is paused', async ({ player, page }) => {
  await player.day.waitForTown();
  await player.day.beginTheDay();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
});
