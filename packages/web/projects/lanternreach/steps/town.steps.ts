/**
 * The town itself: event scenes, the seed's dressings, ambient life, and Bram's patrol.
 */
import { expect } from '@playwright/test';
import type { EventId, GameState } from '@lanternreach/engine';
import { Given, Then } from '../fixtures';
import { engine, staging } from '../game';
import type { Player } from '../support/player';
import { expectButtonAt } from '../support/stage';
import { patrolRecord, stateFor, watchPatrol } from '../support/town';

/** The saved game a town scenario loaded. */
/** Longer than Bram's usual pause at a patrol stop. */
const STAY_PUT_MS = 4500;

const savedGame = (player: Player) => player.memo['saved'] as GameState;

async function preset(player: Player, game: GameState): Promise<void> {
  player.memo['saved'] = game;
  await player.presetSave(game);
}

function patrolStage(player: Player) {
  const game = savedGame(player);
  return {
    seed: game.seed,
    day: game.day,
    dayBegun: true,
    present: staging.presentOf(game),
    event: 'patrol' as const,
  };
}

async function stoppedAtAStop(player: Player): Promise<void> {
  // He reaches the next stop and waits there: his button is back, over the stop. His pause can end
  // between separate reads on a loaded machine, so read all three together until they agree.
  const stops = staging.patrolStops(patrolStage(player));
  await expect(async () => {
    await expect(player.day.world).toHaveAttribute('data-patrol', 'still', { timeout: 1_000 });
    const at = await player.day.patrolPoint();
    expect(
      stops.some((s) => s.x === at.x && s.y === at.y),
      'paused on a patrol stop',
    ).toBe(true);
    await expectButtonAt(player.day, 'bram', at);
  }).toPass({ timeout: 15_000 });
}

Then('the town has been drawn', async ({ player }) => {
  await player.day.waitForTown();
});

Given(
  'my saved game is the first day the engine draws {string}',
  async ({ player }, event: EventId) => {
    const game = stateFor(event);
    expect(engine.eventOf(engine.beginDay(game)), 'the picked state really has this event').toBe(
      event,
    );
    await preset(player, game);
  },
);

Given('my saved game is the night after a whisper on the first storm day', async ({ player }) => {
  const begun = engine.beginDay(stateFor('storm'));
  const card = engine.availableCards(begun)[0]!.id;
  await preset(player, engine.whisper(begun, 'gus', card));
});

Given(
  'my saved game is a new game on the first seed with 5 or more dressings, the cat among them',
  async ({ player }) => {
    let seed = 1;
    while (staging.dressingFor(seed).length < 5 || !staging.dressingFor(seed).includes('cat'))
      seed++;
    await preset(player, engine.newGame(seed));
  },
);

Given('I have returned to the game, with the town drawn', async ({ player }) => {
  await player.returnToGame();
  await player.day.waitForTown();
});

Then(
  'the town shows the {string} event, as the engine decides',
  async ({ player }, event: string) => {
    const begun = engine.beginDay(savedGame(player));
    expect(engine.eventOf(begun)).toBe(event);
    await expect(player.day.world).toHaveAttribute('data-event', engine.eventOf(begun));
  },
);

Then('the town shows the {string} event', async ({ player }, event: string) => {
  await expect(player.day.world).toHaveAttribute('data-event', event);
});

Then("the town shows the seed's dressing", async ({ player }) => {
  await expect(player.day.world).toHaveAttribute(
    'data-dressing',
    staging.dressingFor(savedGame(player).seed).join(','),
  );
});

Then('a picture of the town is attached', async ({ page, $testInfo }) => {
  await $testInfo.attach('town', {
    body: await page.screenshot(),
    contentType: 'image/png',
  });
});

Then("the town's ambient life is {string}", async ({ player }, state: string) => {
  await expect(player.day.world).toHaveAttribute('data-ambient', state);
});

Then('Bram is not walking his patrol', async ({ player }) => {
  await expect(player.day.world).toHaveAttribute('data-patrol', 'off');
});

Then("Bram's tap target sits over his first patrol stop", async ({ player }) => {
  await expectButtonAt(player.day, 'bram', staging.patrolStops(patrolStage(player))[0]!);
});

Given("I am watching Bram's patrol", async ({ player, page }) => {
  expect(staging.patrolStops(patrolStage(player)).length).toBeGreaterThan(1);
  await watchPatrol(page);
});

Then('Bram sets off on his patrol and his button is gone while he walks', async ({ player }) => {
  await player.day.waitForStroll();
  await expect(player.day.world).toHaveAttribute('data-patrol', 'moving', {
    timeout: 15_000,
  });
  await expect(player.day.townsperson('bram')).toHaveCount(0);
  await expect(player.day.people).toHaveCount(patrolStage(player).present.length - 1);
});

Then('Bram stops at a patrol stop with his button over him', async ({ player }) => {
  await stoppedAtAStop(player);
});

Given('Bram has stopped at a patrol stop', async ({ player }) => {
  await expect(player.day.world).toHaveAttribute('data-patrol', 'moving', {
    timeout: 15_000,
  });
  await stoppedAtAStop(player);
});

Then('Bram stays where he stopped well past his usual pause', async ({ player, page }) => {
  // Read where he stopped now: on a slow machine the tap can land at a later stop.
  await expect(player.day.world).toHaveAttribute('data-patrol', 'still');
  const held = await player.day.patrolPoint();
  // Move the game's clock on past his usual pause: no real waiting, however busy the machine.
  await page.clock.runFor(STAY_PUT_MS);
  await expect(player.day.world).toHaveAttribute('data-patrol', 'still');
  expect(await player.day.patrolPoint()).toEqual(held);
});

Then(
  'Bram walked, his button never showed while he walked, and only the morning stroll raised the stroll flag',
  async ({ page }) => {
    const rec = await patrolRecord(page);
    expect(rec.moved).toBe(true);
    expect(rec.stale, 'Bram button while he moves').toBe(0);
    expect(rec.strolls, 'the stroll flag goes up once (the morning stroll)').toBeLessThanOrEqual(1);
  },
);

Then('the town is still again within {int} seconds', async ({ player }, s: number) => {
  await expect(player.day.world).toHaveAttribute('data-propfx', '', {
    timeout: s * 1000,
  });
});
