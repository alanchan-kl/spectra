import { expect } from '@playwright/test';
import { badges, copy, engine } from '../../game';
import { Given, Then, When } from '../../fixtures';
import { carefulWin, scenario, viaJson } from '../../support/plans';

// Scripted runs, checked in the engine alone

When('the engine replays the {string} run', async ({ player }, name: string) => {
  player.plan = scenario(name).plan;
});

Then('it ends in {string} after {int} day(s)', async ({ player }, ending: string, days: number) => {
  expect(player.run.final.ending).toBe(ending);
  expect(player.run.steps).toHaveLength(days);
});

Given('I am following a careful run that reveals the truth', async ({ player }) => {
  player.plan = carefulWin();
  player.seed = player.plan.seed;
});

// The ending screen

Then("the save is the engine's new game for seed {int}", async ({ player }, seed: number) => {
  expect(await player.readSave()).toEqual(viaJson(engine.newGame(seed)));
});

Then('the ending title reads {string}', async ({ player }, title: string) => {
  await expect(player.ending.title).toHaveText(title);
});

Then('no further day is offered', async ({ player }) => {
  await expect(player.day.screen).toHaveCount(0);
});

Then("the meters show the engine's doubt with suspicion 5\\/5", async ({ player }) => {
  await player.day.expectMeters({ doubt: player.run.final.doubt, suspicion: 5 });
});

Then('the run ended before day 4', async ({ player }) => {
  expect(player.run.final.day).toBeLessThan(4);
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

Then('the day screen is gone', async ({ player }) => {
  await expect(player.day.screen).toHaveCount(0);
});

Then('there is no whisper button', async ({ player }) => {
  await expect(player.day.whisperButton).toHaveCount(0);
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

// Epilogues and badges

const epilogueOf = (player: import('../../support/player').Player) =>
  copy.EPILOGUES[player.run.final.mystery.secret][player.run.final.ending!];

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

Then('every badge the game awards for the run is shown as earned', async ({ player }) => {
  const earned = badges.badgesFor(player.run.final, { secrets: [], sSecrets: [] });
  expect(earned, 'fixture: a careful win earns Clean hands').toContain('clean-hands');
  for (const id of earned) await expect(player.ending.badgeEarned(id)).toBeVisible();
});

Then('the {string} badge is shown as earned', async ({ player }, id: string) => {
  await expect(player.ending.badgeEarned(id)).toBeVisible();
});

Then('no badges are shown', async ({ player }) => {
  await expect(player.ending.badgesEarned).toHaveCount(0);
});

Then('the Journal counts {int} game(s) played', async ({ player, page }, n: number) => {
  // On the ending screen the count is in storage; on the Journal it is on screen.
  if (await player.journal.screen.isVisible())
    await expect(player.journal.played).toHaveText(String(n));
  else expect((await player.readJournal()).played).toBe(n);
});

Given('my Journal already holds the epilogue for that secret and ending', async ({ player }) => {
  await player.presetJournal({
    secrets: [],
    endings: ['truth'],
    best: 'A',
    played: 1,
    lastSeed: null,
    epilogues: [copy.epilogueKey(player.run.final.mystery.secret, 'truth')],
  });
});
