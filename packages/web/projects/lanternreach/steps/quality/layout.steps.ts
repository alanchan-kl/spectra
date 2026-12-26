import { expect } from '@playwright/test';
import type { GameState, TownsfolkId } from '@lanternreach/engine';
import { badges, copy, engine } from '../../game';
import { Given, Then, When } from '../../fixtures';
import { carefulWin, POINTER, replay, scenario } from '../../support/plans';
import { JOURNAL_KEY } from '../../support/player';

/** In the order the old layout check talked to them. */
const EVERYONE: TownsfolkId[] = ['nell', 'corin', 'rosa', 'pip', 'mags', 'gus', 'odo', 'bram'];

When('I open the title', async ({ player }) => {
  await player.openTitle();
});

Then('double-tap zoom is off and pinch zoom is still allowed', async ({ page }) => {
  const touch = await page.evaluate(() => ({
    html: getComputedStyle(document.documentElement).touchAction,
    viewport: document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '',
  }));
  expect(touch.html).toBe('manipulation');
  expect(touch.viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b/);
});

Then('the How to play sheet is shown', async ({ player }) => {
  await expect(player.title.byId('modal', 'how-to-play')).toBeVisible();
});

Then('the first-time question is shown', async ({ player }) => {
  await expect(player.title.firstTime).toBeVisible();
});

// Name plates

Then('my name plate reads "You", and Odo\'s and Pip\'s read their names', async ({ player }) => {
  await expect(player.day.namePlate('you')).toHaveText('You');
  await expect(player.day.namePlate('odo')).toHaveText('Odo');
  await expect(player.day.namePlate('pip')).toHaveText('Pip');
});

Then('at least {int} name plates are shown and none overlap', async ({ player }, min: number) => {
  const plates = await player.day.namePlates.evaluateAll((els) =>
    els.map((e) => ({ id: e.textContent, ...e.getBoundingClientRect().toJSON() })),
  );
  expect(plates.length).toBeGreaterThanOrEqual(min);
  const overlaps: string[] = [];
  for (const [i, a] of plates.entries())
    for (const b of plates.slice(i + 1))
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
        overlaps.push(`${a.id}/${b.id}`);
  expect(overlaps).toEqual([]);
});

// Crafted saves (states that take many days to reach by play)

Given(
  'my saved game is on day {int} of seed {int}',
  async ({ player }, day: number, seed: number) => {
    await player.presetSave({ ...engine.newGame(seed), day });
  },
);

Given(
  'my saved game is on day {int} of seed {int}, with the day begun',
  async ({ player }, day: number, seed: number) => {
    await player.presetSave({ ...engine.newGame(seed), day, dayBegun: true });
  },
);

/** A mid-game state with everything in the notebook: the tallest, widest case. */
Given('my saved game is a mid-game with every notebook page written', async ({ player }) => {
  const g = engine.newGame(4);
  const { secret } = g.mystery;
  const full: GameState = {
    ...g,
    day: 2,
    dayBegun: true,
    hintsHeard: ['nell', 'rosa', 'pip', 'mags', 'gus', 'odo', 'bram'],
    revealed: ['rosa', 'pip', 'mags'],
    cluesFound: [engine.clueCard(secret), engine.proofCard(secret)],
    strangerTold: ['gus', 'odo'],
    wishUsed: true,
  };
  await player.presetSave(full);
});

Given('my path is guided stage {int}', async ({ player }, stage: number) => {
  await player.presetPath({ mode: 'guided', stage });
});

Given(
  'my saved game is the finished guided game of seed {int}',
  async ({ player }, seed: number) => {
    await player.presetSave(replay(seed, POINTER, 1).final);
  },
);

Given('my saved game is the finished {string} run', async ({ player }, name: string) => {
  await player.presetSave(scenario(name).plan.final);
});

Given(
  'my Journal and save are from a careful win that just earned a new epilogue and two badges',
  async ({ player }) => {
    const win = carefulWin().final;
    const earned = ['clean-hands', 'priests-word'];
    await player.presetJournal({
      secrets: [win.mystery.secret],
      endings: ['truth'],
      best: 'A',
      played: 1,
      lastSeed: win.seed,
      epilogues: [`${win.mystery.secret}:truth`],
      badges: earned,
      sSecrets: [],
      lastResult: { seed: win.seed, newEpilogue: true, badges: earned },
    });
    await player.presetSave(win);
  },
);

Given('my Journal holds the full collection', async ({ page }) => {
  await page.addInitScript(
    ([k, v]) => localStorage.setItem(k!, v!),
    [
      JOURNAL_KEY,
      JSON.stringify({
        secrets: ['debts', 'married', 'smuggling', 'name'],
        endings: ['truth', 'hollow', 'wedding', 'caught'],
        best: 'S',
        played: 40,
        lastSeed: null,
        epilogues: [...copy.EPILOGUE_KEYS],
        badges: badges.BADGES.map((b) => b.id),
        sSecrets: [],
        lastResult: null,
      }),
    ],
  );
});

// Walking through several screens, logging each one's layout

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
          'leave button': player.day.button('leave'),
        },
        // The hint dialogues (named people) are also checked for text cut off.
        uncut: named ? undefined : player.day.dialogue,
      });
      await player.day.leaveConversation();
      await expect(player.day.dialogue).toHaveCount(0);
    }
  },
);

When("I play the run to its ending, checking each night's layout", async ({ player }) => {
  for (const step of player.run.steps) {
    await player.playDay(step);
    await player.layout.check(`night ${step.day}`, {
      onScreen: { 'continue button': player.night.button('continue') },
    });
    await player.night.continue();
  }
  await expect(player.ending.screen).toBeVisible();
});

When('I go through every Journal tab', async ({ player }) => {
  for (const tab of ['epilogues', 'badges', 'records'] as const) {
    await player.journal.openTab(tab);
    await expect(player.journal.byId('panel', `journal-${tab}`)).toBeVisible();
    await player.layout.check(`journal ${tab}`, {
      onScreen: { 'close button': player.journal.button('close-journal') },
      uncut: player.journal.screen,
    });
  }
});

Then('every screen I passed through fitted', async ({ player }) => {
  expect(player.layout.screens.length, 'screens checked').toBeGreaterThan(0);
  expect(player.layout.problems).toEqual([]);
});

// Single screens

When('I open the menu', async ({ player }) => {
  await player.menu.open();
});

Then('I am offered the {string} card', async ({ player }, id: string) => {
  await expect(player.day.card(id)).toBeVisible();
});

When('I close the notebook', async ({ player }) => {
  await player.day.button('close-notebook').click();
});

Then('the notebook lists {int} hints', async ({ player }, n: number) => {
  await expect(player.day.notebookItems('hint')).toHaveCount(n);
});

Then('no name plate or tap target shows through the dialogue', async ({ player }) => {
  await expect(player.day.dialogue).toBeVisible();
  expect(await player.day.showingThroughDialogue()).toEqual([]);
});

Then('the pointer hint is fully on screen', async ({ player }) => {
  await expect(player.day.pointerHint).toBeInViewport({ ratio: 1 });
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

Then('the epilogue is shown with {int} badges earned', async ({ player }, n: number) => {
  await expect(player.ending.epilogueSection).toBeVisible();
  await expect(player.ending.all('row', 'badge-earned-')).toHaveCount(n);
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

// Assets

Given('I am watching for requests that leave the game', async ({ page, baseURL, player }) => {
  page.on('request', (r) => {
    const url = r.url();
    if (!url.startsWith(baseURL!) && !url.startsWith('data:') && !url.startsWith('blob:'))
      player.foreign.push(url);
  });
});

Then('no request left the game', async ({ player }) => {
  expect(player.foreign).toEqual([]);
});

Then('the {string} and {string} fonts are loaded', async ({ page }, a: string, b: string) => {
  const loaded = await page.evaluate(() =>
    [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')),
  );
  expect(loaded).toEqual(expect.arrayContaining([a, b]));
});

Then('the portrait and the town are scaled pixel for pixel', async ({ player }) => {
  await expect(player.day.dialogue).toBeVisible();
  const portrait = await player.day.dialogue
    .locator('img')
    .first()
    .evaluate((e) => getComputedStyle(e).imageRendering);
  const canvas = await player.day.world
    .locator('canvas')
    .first()
    .evaluate((e) => getComputedStyle(e).imageRendering);
  expect(portrait).toMatch(/pixelated|crisp-edges/);
  expect(canvas).toMatch(/pixelated|crisp-edges/);
});
