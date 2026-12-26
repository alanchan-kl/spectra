import { expect } from '@playwright/test';
import type { GameState, TownsfolkId } from '@lanternreach/engine';
import { copy, engine } from '../../game';
import { Given, Then, When } from '../../fixtures';
import type { Player } from '../../support/player';
import { expectTargetsAt, recordStroll, strollRecord } from '../../support/stage';

const idOf = (name: string) => name.toLowerCase() as TownsfolkId;

/** The hint the engine gives this person in this game. */
function hintOf(player: Player, name: string): string {
  return copy.hintLine(engine.newGame(player.seed!).mystery.hints[idOf(name)]!);
}

// The morning card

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

Then('the morning card says {string}', async ({ player }, text: string) => {
  await expect(player.day.eventCard).toContainText(text);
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

Then('nobody can be talked to yet', async ({ player }) => {
  await expect(player.day.people).toHaveCount(0);
  await expect(player.day.dialogue).toHaveCount(0);
});

Then('{word} can be talked to', async ({ player }, name: string) => {
  await expect(player.day.people).not.toHaveCount(0);
  await expect(player.day.townsperson(idOf(name))).toBeVisible();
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

// Talking and the notebook

When('I talk to {word}', async ({ player }, name: string) => {
  await player.day.talkTo(idOf(name));
});

Given('I have talked to {word}', async ({ player }, name: string) => {
  await player.day.talkTo(idOf(name));
});

Given('I have left the conversation', async ({ player }) => {
  await player.day.leaveConversation();
});

Then("{word}'s hint from the engine is shown", async ({ player }, name: string) => {
  await expect(player.day.hint).toHaveText(hintOf(player, name));
});

Then('no hint is shown', async ({ player }) => {
  await expect(player.day.hint).toHaveCount(0);
});

Then('{word} says {string}', async ({ player }, _name: string, text: string) => {
  await expect(player.day.noHint).toContainText(text);
});

Then('the conversation opens with no hint', async ({ player }) => {
  await expect(player.day.dialogue).toBeVisible();
  await expect(player.day.hint).toHaveCount(0);
});

Then('the save records hints heard from {word}', async ({ player }, name: string) => {
  expect((await player.readSave()).hintsHeard).toEqual([idOf(name)]);
});

Then('the save records no hints heard', async ({ player }) => {
  expect((await player.readSave()).hintsHeard).toEqual([]);
});

When('I open the notebook', async ({ player }) => {
  await player.day.openNotebook();
});

Given('I have opened the notebook', async ({ player }) => {
  await player.day.openNotebook();
});

When('I press Escape', async ({ page }) => {
  await page.keyboard.press('Escape');
});

Then('the notebook is closed', async ({ player }) => {
  await expect(player.day.notebook).toBeHidden();
});

Then("the notebook holds {word}'s hint, under her name", async ({ player }, name: string) => {
  const item = player.day.notebookItem('hint', idOf(name));
  await expect(item).toContainText(hintOf(player, name));
  await expect(item).toContainText(name);
});

// Day events

/** The person the day-2 stranger names, from the engine. */
const tipOf = (player: Player) => player.run.afterBegin[1]!.strangerTold[0]!;

Then("the morning card says the stranger's tip from the engine", async ({ player }) => {
  await expect(player.day.eventCard).toContainText(copy.EVENT_COPY.stranger.title);
  await expect(player.day.eventCard).toContainText(
    `${engine.CHARACTERS[tipOf(player)].name} knows something`,
  );
});

Then("the notebook holds the innkeeper's tip from the engine", async ({ player }) => {
  const tip = tipOf(player);
  await expect(player.day.notebookItem('tip', tip)).toContainText(
    `The innkeeper says ${engine.CHARACTERS[tip].name} knows something.`,
  );
});

Then(
  'the notebook lists exactly the clues the engine has found by day {int}',
  async ({ player }, day: number) => {
    const found = player.run.afterBegin[day - 1]!.cluesFound;
    for (const c of found) await expect(player.day.notebookItem('clue', c)).toBeVisible();
    await expect(player.day.notebookItems('clue')).toHaveCount(found.length);
  },
);

Then('everyone but Pip can be talked to', async ({ player }) => {
  await expect(player.day.people).toHaveCount(engine.TOWNSFOLK.length - 1);
  await expect(player.day.townsperson('pip')).toHaveCount(0);
});

Then('I am offered cards to whisper', async ({ player }) => {
  await expect(player.day.cards.first()).toBeVisible();
});

Then('no note says Pip is ill', async ({ player }) => {
  await expect(player.day.text('pip-ill')).toHaveCount(0);
});

// The moved-up wedding (R14: it only moves up when tonight can still win the truth)

function day3(withProof: boolean): GameState {
  const g = engine.newGame(1);
  return {
    ...g,
    day: 3,
    mystery: { ...g.mystery, events: ['calm', 'quiet', 'moved-up', 'quiet'] },
    doubt: withProof ? 90 : 0,
    cluesFound: withProof ? [engine.proofCard(g.mystery.secret)] : [],
  };
}

Given('my saved game is on day 3 of seed 1, with the proof found', async ({ player }) => {
  await player.presetSave(day3(true));
});

Given('my saved game is on day 3 of seed 1, without the proof', async ({ player }) => {
  await player.presetSave(day3(false));
});

// The morning stroll

Then('the town has been drawn with nobody walking', async ({ player }) => {
  await expect(player.day.world).toHaveAttribute('data-status', 'ready');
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
  await expect(player.day.world).toHaveAttribute('data-stroll', 'done', { timeout: 400 });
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
