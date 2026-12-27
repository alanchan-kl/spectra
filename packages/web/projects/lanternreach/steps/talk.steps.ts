/**
 * Talking to townsfolk: who can be talked to, their hints, the cards on offer, and the notebook.
 */
import { expect } from '@playwright/test';
import type { TownsfolkId } from '@lanternreach/engine';
import { Given, Then, When } from '../fixtures';
import { copy, engine } from '../game';
import type { Player } from '../support/player';

const idOf = (name: string) => name.toLowerCase() as TownsfolkId;

/** The hint the engine gives this person in this game. */
function hintOf(player: Player, name: string): string {
  return copy.hintLine(engine.newGame(player.seed!).mystery.hints[idOf(name)]!);
}

/** The person the day-2 stranger names, from the engine. */
const tipOf = (player: Player) => player.run.afterBegin[1]!.strangerTold[0]!;

/** In the order the old layout check talked to them. */
const EVERYONE: TownsfolkId[] = ['nell', 'corin', 'rosa', 'pip', 'mags', 'gus', 'odo', 'bram'];

Then('the morning card says {string}', async ({ player }, text: string) => {
  await expect(player.day.eventCard).toContainText(text);
});

Then('nobody can be talked to yet', async ({ player }) => {
  await expect(player.day.people).toHaveCount(0);
  await expect(player.day.dialogue).toHaveCount(0);
});

Then('{word} can be talked to', async ({ player }, name: string) => {
  await expect(player.day.people).not.toHaveCount(0);
  await expect(player.day.townsperson(idOf(name))).toBeVisible();
});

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
  await expect(player.day.pipIllNote).toHaveCount(0);
});

When(
  /^I (?:talk|have talked) to (.+) in turn, leaving each time$/,
  async ({ player }, who: string) => {
    const named = who === 'everyone';
    const ids = named
      ? EVERYONE
      : who.split(/, | and /).map((n) => n.trim().toLowerCase() as TownsfolkId);
    for (const id of ids) {
      await player.day.talkTo(id);
      await player.layout.check(`dialogue: ${id}`, {
        onScreen: {
          dialogue: player.day.dialogue,
          'whisper button': player.day.whisperButton,
          'leave button': player.day.leaveButton,
        },
        // The hint dialogues (named people) are also checked for text cut off.
        uncut: named ? undefined : player.day.dialogue,
      });
      await player.day.leaveConversation();
      await expect(player.day.dialogue).toHaveCount(0);
    }
  },
);

Then('I am offered the {string} card', async ({ player }, id: string) => {
  await expect(player.day.card(id)).toBeVisible();
});

When('I close the notebook', async ({ player }) => {
  await player.day.closeNotebookButton.click();
});

Then('the notebook lists {int} hints', async ({ player }, n: number) => {
  await expect(player.day.notebookItems('hint')).toHaveCount(n);
});
