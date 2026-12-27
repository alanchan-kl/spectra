/**
 * Wren and the guided path: her introductions, the pointer, the meters each stage shows, and the
 * path saved as the player goes.
 */
import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { copy, engine } from '../game';

/** Who the guided game wants the player to talk to on day 1, from the engine. */
function pointerTarget(player: import('../../support/player').Player): string {
  return engine.pointerTarget(player.run.afterBegin[0]!)!;
}

When('I talk to the person Wren points at', async ({ player }) => {
  await player.day.talkTo(pointerTarget(player));
});

Then('I see only the doubt meter, aiming for {string}', async ({ player }, goal: string) => {
  await expect(player.day.doubt).toBeVisible();
  await expect(player.day.doubtGoal).toHaveText(goal);
  await expect(player.day.suspicion).toHaveCount(0);
});

Then('there is no doubt goal', async ({ player }) => {
  await expect(player.day.doubtGoal).toHaveCount(0);
});

Then('I see the suspicion meter', async ({ player }) => {
  await expect(player.day.suspicion).toBeVisible();
});

Then('Wren introduces stage {int}', async ({ player }, stage: 1 | 2) => {
  await expect(player.day.stageIntro).toContainText(copy.STAGE_INTRO[stage]);
});

Then('Wren gives no introduction', async ({ player }) => {
  await expect(player.day.stageIntro).toHaveCount(0);
});

Then('Wren points at exactly one person, the one the engine picks', async ({ player }) => {
  await expect(player.day.pointed).toHaveCount(1);
  await expect(player.day.townsperson(pointerTarget(player))).toHaveAttribute(
    'data-pointer',
    'true',
  );
});

Then('Wren still points at the person the engine picks', async ({ player }) => {
  await expect(player.day.townsperson(pointerTarget(player))).toHaveAttribute(
    'data-pointer',
    'true',
    { timeout: 60_000 },
  );
});

Then('the pointer hint is shown', async ({ player }) => {
  await expect(player.day.pointerHint).toBeVisible();
});

Then('I am offered no lie cards', async ({ player }) => {
  await expect(player.day.lieCards).toHaveCount(0);
  await expect(player.day.dialogue).not.toContainText('ROMANTICISE');
});

Then('my path is saved as guided stage {int}', async ({ player }, stage: number) => {
  const path = await player.readPath();
  if (stage === 1) expect(path).toEqual({ mode: 'guided', stage: 1, lastSeed: null });
  else expect(path).toMatchObject({ mode: 'guided', stage });
});

When('I play the guided game to its ending', async ({ player }) => {
  await player.playToEnding();
});

Given('I have played the guided game to its ending', async ({ player }) => {
  expect(player.run.final.ending, 'the guided plan ends in the truth').toBe('truth');
  await player.playToEnding();
});

Then('the pointer hint is fully on screen', async ({ player }) => {
  await expect(player.day.pointerHint).toBeInViewport({ ratio: 1 });
});
