/**
 * The Journal: its tabs, secrets found, endings seen, best grade, epilogues and badges.
 */
import { expect } from '@playwright/test';
import { Given, Then, When } from '../fixtures';
import { badges, copy, engine } from '../game';
import type { JournalTab } from '../pages/journal.page';

const SECRETS = ['debts', 'married', 'smuggling', 'name'];

const ENDINGS = ['truth', 'hollow', 'wedding', 'caught'];

const tabOf = (name: string) => name.toLowerCase() as JournalTab;

Then('the Journal counts {int} game(s) played', async ({ player, page }, n: number) => {
  // On the ending screen the count is in storage; on the Journal it is on screen.
  if (await player.journal.screen.isVisible())
    await expect(player.journal.played).toHaveText(String(n));
  else expect((await player.readJournal()).played).toBe(n);
});

When('I open the Journal', async ({ player }) => {
  await player.journal.open();
});

Given('I have opened the Journal', async ({ player }) => {
  await player.journal.open();
});

When('I open the {word} tab', async ({ player }, name: string) => {
  await player.journal.openTab(tabOf(name));
});

When('I close the Journal', async ({ player }) => {
  await player.journal.close();
});

Then('the Journal is closed', async ({ player }) => {
  await expect(player.journal.screen).toBeHidden();
});

Then('all 4 secrets are unfound', async ({ player }) => {
  for (const id of SECRETS)
    await expect(player.journal.secret(id)).toHaveAttribute('data-found', 'false');
});

Then('all 4 endings are unseen', async ({ player }) => {
  for (const id of ENDINGS)
    await expect(player.journal.ending(id)).toHaveAttribute('data-seen', 'false');
});

Then('the {string} secret is found and no other is', async ({ player }, secret: string) => {
  await expect(player.journal.secret(secret)).toHaveAttribute('data-found', 'true');
  for (const id of SECRETS.filter((s) => s !== secret))
    await expect(player.journal.secret(id)).toHaveAttribute('data-found', 'false');
});

Then('the {string} secret is found', async ({ player }, secret: string) => {
  await expect(player.journal.secret(secret)).toHaveAttribute('data-found', 'true');
});

Then("the run's secret is marked found", async ({ player }) => {
  await expect(player.journal.secret(player.run.final.mystery.secret)).toHaveAttribute(
    'data-found',
    'true',
  );
});

Then(
  'the {string} ending is seen and {string} is not',
  async ({ player }, seen: string, unseen: string) => {
    await expect(player.journal.ending(seen)).toHaveAttribute('data-seen', 'true');
    await expect(player.journal.ending(unseen)).toHaveAttribute('data-seen', 'false');
  },
);

Then('the {string} ending is seen', async ({ player }, ending: string) => {
  await expect(player.journal.ending(ending)).toHaveAttribute('data-seen', 'true');
});

Then('the best grade reads {string}', async ({ player }, grade: string) => {
  await expect(player.journal.best).toHaveText(grade);
  await expect(player.journal.best).toHaveAttribute('data-grade', grade);
});

Then("the best grade is the engine's grade for the run", async ({ player }) => {
  await expect(player.journal.best).toHaveAttribute(
    'data-grade',
    engine.gradeOf(player.run.final)!,
  );
});

Then('the {word} tab is selected', async ({ player }, name: string) => {
  await expect(player.journal.tab(tabOf(name))).toHaveAttribute('aria-selected', 'true');
});

Then('the {word} tab reads {string}', async ({ player }, name: string, text: string) => {
  await expect(player.journal.tab(tabOf(name))).toContainText(text);
});

When("I open the run's epilogue", async ({ player }) => {
  const { secret } = player.run.final.mystery;
  await player.journal.epilogueRow(secret, player.run.final.ending!).click();
});

Then("it expands to the epilogue for the run's secret and ending", async ({ player }) => {
  const { secret } = player.run.final.mystery;
  const ending = player.run.final.ending!;
  await expect(player.journal.epilogueRow(secret, ending)).toHaveAttribute('aria-expanded', 'true');
  await expect(player.journal.epilogueText(secret, ending)).toHaveText(
    copy.EPILOGUES[secret][ending],
  );
});

Then('the Journal shows the {string} badge as earned', async ({ player }, id: string) => {
  await expect(player.journal.badge(id)).toHaveAttribute('data-earned', 'true');
});

Then('the Journal shows the {string} badge as not earned', async ({ player }, id: string) => {
  await expect(player.journal.badge(id)).toHaveAttribute('data-earned', 'false');
});

When('I go through every Journal tab', async ({ player }) => {
  for (const tab of ['epilogues', 'badges', 'records'] as const) {
    await player.journal.openTab(tab);
    await expect(player.journal.panel(tab)).toBeVisible();
    await player.layout.check(`journal ${tab}`, {
      onScreen: { 'close button': player.journal.closeButton },
      uncut: player.journal.screen,
    });
  }
});

When(
  'I open the {string} epilogue for the {string} ending',
  async ({ player }, secret: string, ending: string) => {
    await player.journal.openTab('epilogues');
    await player.journal.epilogueRow(secret, ending).click();
    player.openedEpilogue = [secret, ending];
  },
);

Then("that epilogue's text is shown", async ({ player }) => {
  const [secret, ending] = player.openedEpilogue!;
  await expect(player.journal.epilogueText(secret, ending)).toBeVisible();
});
