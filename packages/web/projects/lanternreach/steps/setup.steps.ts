/**
 * Givens that prepare a scenario before it plays: reduced motion, the run or seed, saved
 * games, the Journal, the screen size, the test clock.
 */
import type { GameState } from '@lanternreach/engine';
import { Given } from '../fixtures';
import { badges, copy, engine, store } from '../game';
import { carefulWin, POINTER, replay, scenario, viaJson } from '../support/plans';
import { JOURNAL_KEY, SAVE_KEY } from '../support/player';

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

const day2 = () => viaJson(scenario('truth').plan.afterContinue[0]);

/** Saves that must never crash the game, by what is wrong with them. */
const DAMAGED: Record<string, () => string> = {
  'not JSON at all': () => '{oops',
  'an old save version': () => JSON.stringify({ version: 0, day: 1 }),
  'valid JSON, wrong shape': () => JSON.stringify({ hello: 'world' }),
  // `lastNight: undefined` is dropped by JSON: a night phase with no log to show.
  'a night with no night log': () =>
    JSON.stringify({ ...day2(), phase: 'night', lastNight: undefined }),
  'a doubt value out of range': () => JSON.stringify({ ...day2(), doubt: 900 }),
};

Given('my saved game is on day 3 of seed 1, with the proof found', async ({ player }) => {
  await player.presetSave(day3(true));
});

Given('my saved game is on day 3 of seed 1, without the proof', async ({ player }) => {
  await player.presetSave(day3(false));
});

Given('I am following a careful run that reveals the truth', async ({ player }) => {
  player.plan = carefulWin();
  player.seed = player.plan.seed;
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

Given('I prefer reduced motion', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
});

Given('I am following the {string} run', async ({ player }, name: string) => {
  const sc = scenario(name);
  player.plan = sc.plan;
  player.seed = sc.seed;
});

Given('my screen is {int}x{int}', async ({ page }, width: number, height: number) => {
  await page.setViewportSize({ width, height });
});

Given(
  'my Journal records the {string} secret, the {string} ending, best grade {string} and {int} game(s)',
  async ({ player }, secret: string, ending: string, best: string, played: number) => {
    await player.presetJournal({
      secrets: [secret],
      endings: [ending],
      best,
      played,
      lastSeed: 5,
    });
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

Given('the game clock is under test control', async ({ page }) => {
  await page.clock.install();
});

Given(
  'my saved game is a seed {int} game whose day has begun',
  async ({ player }, seed: number) => {
    await player.presetSave({ ...engine.newGame(seed), dayBegun: true });
  },
);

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
        JSON.stringify({
          secrets: [],
          endings: ['wedding'],
          best: null,
          played: n,
          lastSeed: 9,
        }),
      ),
    [JOURNAL_KEY, played] as const,
  );
});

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

Given('my save is {}', async ({ player }, problem: string) => {
  const raw = DAMAGED[problem];
  if (!raw) throw new Error(`no damaged save called "${problem}"`);
  await player.openTitle();
  await player.setStorage(SAVE_KEY, raw());
});

Given('I have a save from the first version of the game', async ({ player }) => {
  await player.openTitle();
  await player.setStorage(store.OLD_SAVE_KEY, JSON.stringify({ version: 1, day: 2, phase: 'day' }));
});
