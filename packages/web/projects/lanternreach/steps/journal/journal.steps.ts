import { expect } from '@playwright/test';
import { copy, engine } from '../../game';
import { Given, Then, When } from '../../fixtures';
import type { JournalTab } from '../../pages/journal.page';

const SECRETS = ['debts', 'married', 'smuggling', 'name'];
const ENDINGS = ['truth', 'hollow', 'wedding', 'caught'];
const tabOf = (name: string) => name.toLowerCase() as JournalTab;

Given('my screen is {int}x{int}', async ({ page }, width: number, height: number) => {
  await page.setViewportSize({ width, height });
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

Then('the page does not scroll sideways', async ({ page }) => {
  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
  expect(overflow).toBeLessThanOrEqual(0);
});

Given(
  'my Journal records the {string} secret, the {string} ending, best grade {string} and {int} game(s)',
  async ({ player }, secret: string, ending: string, best: string, played: number) => {
    await player.presetJournal({ secrets: [secret], endings: [ending], best, played, lastSeed: 5 });
  },
);

Given(
  'my Journal is from version 1.2, with the {string} secret and the {string} ending',
  async ({ player }, secret: string, ending: string) => {
    // v1.2 journals have no epilogues, badges or sSecrets fields.
    await player.presetJournal({
      secrets: [secret],
      endings: [ending],
      best: 'S',
      played: 1,
      lastSeed: null,
    });
  },
);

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

Then('the {string} badge is earned', async ({ player }, id: string) => {
  await expect(player.journal.badge(id)).toHaveAttribute('data-earned', 'true');
});

Then('the {string} badge is not earned', async ({ player }, id: string) => {
  await expect(player.journal.badge(id)).toHaveAttribute('data-earned', 'false');
});
