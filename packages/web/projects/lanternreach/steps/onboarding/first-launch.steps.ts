import { expect } from '@playwright/test';
import { copy, engine, explain } from '../../game';
import { Given, Then, When } from '../../fixtures';
import { POINTER, replay } from '../../support/plans';
import { JOURNAL_KEY } from '../../support/player';

type Choice = 'Show me around' | 'I know the way';

Given('I have never played before', async ({ player }) => {
  player.fresh = true;
});

Given('I have not chosen how to play yet', async ({ player }) => {
  player.fresh = true;
});

Given('the next game is drawn from seed {int}', async ({ player }, seed: number) => {
  player.seed = seed;
});

Given('my Journal records {int} finished games', async ({ page }, played: number) => {
  await page.addInitScript(
    ([k, n]) =>
      localStorage.setItem(
        k as string,
        JSON.stringify({ secrets: [], endings: ['wedding'], best: null, played: n, lastSeed: 9 }),
      ),
    [JOURNAL_KEY, played] as const,
  );
});

async function choose(player: import('../../support/player').Player, choice: Choice) {
  if (choice === 'Show me around') player.plan = replay(player.seed ?? 1, POINTER, 1);
  await player.open();
  await player.title.begin();
  await player.title.choosePath(choice);
  await expect(player.day.screen).toBeVisible();
}

When('I choose {string} on first launch', async ({ player }, choice: Choice) => {
  await choose(player, choice);
});

Given('I chose {string} on first launch', async ({ player }, choice: Choice) => {
  await choose(player, choice);
});

When('I begin the day', async ({ player }) => {
  await player.day.beginTheDay();
});

Given('I have begun the day', async ({ player }) => {
  await player.day.beginTheDay();
});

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

Then('I see the suspicion meter and no doubt goal', async ({ player }) => {
  await expect(player.day.suspicion).toBeVisible();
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

Then('the first-time question is not shown', async ({ player }) => {
  await expect(player.title.firstTime).toHaveCount(0);
});

When(
  'I switch the menu path from {string} to {string}',
  async ({ player }, from: string, to: string) => {
    await player.menu.open();
    await player.menu.switchPath(from, to);
  },
);

Given(
  'I switched the menu path from {string} to {string}',
  async ({ player }, from: string, to: string) => {
    await player.menu.open();
    await player.menu.switchPath(from, to);
    await player.menu.close();
  },
);

When('I close the menu', async ({ player }) => {
  await player.menu.close();
});

When('I play the guided game to its ending', async ({ player }) => {
  await player.playToEnding();
});

Given('I have played the guided game to its ending', async ({ player }) => {
  expect(player.run.final.ending, 'the guided plan ends in the truth').toBe('truth');
  await player.playToEnding();
});

When('I play again', async ({ player }) => {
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
