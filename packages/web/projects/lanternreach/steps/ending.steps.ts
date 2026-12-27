/**
 * The ending screen: ending title, grade, checklist and tip, epilogue, badges, playing again.
 */
import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { badges, copy, engine, explain } from '../game';

const epilogueOf = (player: import('../../support/player').Player) =>
  copy.EPILOGUES[player.run.final.mystery.secret][player.run.final.ending!];

Then('the ending title reads {string}', async ({ player }, title: string) => {
  await expect(player.ending.title).toHaveText(title);
});

Then("the ending shows the engine's grade", async ({ player }) => {
  const grade = engine.gradeOf(player.run.final);
  if (grade === null) await expect(player.ending.grade).toHaveCount(0);
  else {
    await expect(player.ending.grade).toHaveAttribute('data-grade', grade);
    await expect(player.ending.grade).toContainText(grade);
  }
});

When('I play again from the ending', async ({ player }) => {
  await player.ending.playAgain();
});

Given('I have played again from the ending', async ({ player }) => {
  await player.ending.playAgain();
  await expect(player.title.screen).toBeVisible();
});

Then("the epilogue for the run's secret and ending is shown", async ({ player }) => {
  await expect(player.ending.epilogueSection).toBeVisible();
  await expect(player.ending.epilogue).toHaveText(epilogueOf(player));
});

Then('the epilogue is marked as new', async ({ player }) => {
  await expect(player.ending.newEpilogue).toBeVisible();
});

Then('the epilogue is not marked as new', async ({ player }) => {
  await expect(player.ending.newEpilogue).toHaveCount(0);
});

Then('the ending shows every badge the game awards for the run as earned', async ({ player }) => {
  const earned = badges.badgesFor(player.run.final, {
    secrets: [],
    sSecrets: [],
  });
  expect(earned, 'fixture: a careful win earns Clean hands').toContain('clean-hands');
  for (const id of earned) await expect(player.ending.badgeEarned(id)).toBeVisible();
});

Then('the ending shows the {string} badge as earned', async ({ player }, id: string) => {
  await expect(player.ending.badgeEarned(id)).toBeVisible();
});

Then('the ending shows no badges', async ({ player }) => {
  await expect(player.ending.badgesEarned).toHaveCount(0);
});

Then('the ending screen is shown', async ({ player }) => {
  await expect(player.ending.screen).toBeVisible();
});

Then('the ending is {string}', async ({ player }, ending: string) => {
  await expect(player.ending.screen).toHaveAttribute('data-ending', ending);
});

When('I play again and start the next game', async ({ player }) => {
  await expect(player.ending.screen).toBeVisible();
  await player.ending.playAgain();
  await player.title.startGame();
  await expect(player.day.screen).toBeVisible();
});

Then("the ending checklist matches the game's own explanation", async ({ player }) => {
  const why = explain.explainEnding(player.run.final);
  await expect(player.ending.checklist).toBeVisible();
  await expect(player.ending.checks).toHaveCount(why.items.length);
  for (const item of why.items) {
    await expect(player.ending.check(item.id)).toContainText(item.text);
    await expect(player.ending.check(item.id)).toHaveAttribute('data-ok', String(item.ok));
  }
  await expect(player.ending.tip).toContainText(why.tip);
});

Then('no grade is shown', async ({ player }) => {
  await expect(player.ending.grade).toHaveCount(0);
});

Then('the ending checklist is shown', async ({ player }) => {
  await expect(player.ending.checklist).toBeVisible();
});

Then('the ending checklist has {int} checks', async ({ player }, n: number) => {
  await expect(player.ending.checks).toHaveCount(n);
});

Then('the ending tip is shown', async ({ player }) => {
  await expect(player.ending.tip).toBeVisible();
});

Then('the ending shows the epilogue with {int} badges earned', async ({ player }, n: number) => {
  await expect(player.ending.epilogueSection).toBeVisible();
  await expect(player.ending.badgeRows).toHaveCount(n);
});
