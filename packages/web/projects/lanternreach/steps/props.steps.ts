/**
 * Props in the town: tapping them, the fountain wish, their effects and the pictures of them.
 */
import { expect } from '@playwright/test';
import type { TownsfolkId } from '@lanternreach/engine';
import { Given, Then, When } from '../fixtures';
import { copy, engine, staging } from '../game';
import * as browser from '../support/browser';
import type { Player } from '../support/player';

const PROPS = [
  'fountain',
  'tree-1',
  'tree-2',
  'tree-3',
  'tree-4',
  'lamp-1',
  'lamp-2',
  'lamp-3',
  'lamp-4',
  'lighthouse',
  'boat',
];

/** What the engine's wish does on day 2 of the run, and who it reveals. */
function engineWish(player: Player) {
  const day2 = player.run.afterBegin[1]!;
  const wished = engine.wish(day2);
  const who = wished.revealed.find((id) => !day2.revealed.includes(id)) as TownsfolkId;
  expect(who, 'the engine has a trait left to reveal').toBeDefined();
  return { wished, who };
}

async function effectShot(
  player: Player,
  name: string,
  ms: number,
  attach: (n: string, b: Buffer) => Promise<void>,
): Promise<void> {
  const page = player.page;
  await player.day.tapProp(name);
  await expect(player.day.world).toHaveAttribute('data-propfx', name);
  await page.clock.runFor(ms);
  await attach(name, await page.screenshot());
  await page.clock.runFor(3_000);
  await expect(player.day.world).toHaveAttribute('data-propfx', '');
}

When('I tap every prop in turn', async ({ player, page }) => {
  player.memo['before'] = await player.readSave();
  const view = page.viewportSize()!;
  const problems: string[] = [];
  let tapped = 0;
  for (const name of PROPS) {
    const button = player.day.prop(name);
    if ((await button.count()) !== 1) {
      problems.push(`${name}: not exactly one button`);
      continue;
    }
    const box = (await button.boundingBox())!;
    if (box.width < 44) problems.push(`${name}: width ${box.width}`);
    if (box.height < 44) problems.push(`${name}: height ${box.height}`);
    if (box.x < 0) problems.push(`${name}: off the left edge`);
    if (box.x + box.width > view.width + 0.5) problems.push(`${name}: off the right edge`);
    if ((await player.day.tapProp(name)) === 'tap') tapped++;
    if ((await player.day.dialogue.count()) !== 0) problems.push(`${name}: opened a conversation`);
  }
  player.memo['propProblems'] = problems;
  player.memo['tapped'] = tapped;
});

Then('every prop was one full-size button on screen that opened nobody', async ({ player }) => {
  expect(player.memo['propProblems']).toEqual([]);
});

Then('at least {int} props were reached by a finger', async ({ player }, n: number) => {
  // The rest are reached by keyboard, under the HUD.
  expect(player.memo['tapped'] as number).toBeGreaterThanOrEqual(n);
});

Then('the game was not changed', async ({ player }) => {
  expect(await player.readSave()).toEqual(player.memo['before']);
});

Then('no wish is made', async ({ player }) => {
  await expect(player.day.wishToast).toHaveCount(0);
});

Then('there is no separate wish button', async ({ player }) => {
  await expect(player.day.wishButton).toHaveCount(0);
});

Then('the props come after the people in page order', async ({ player }) => {
  const order = await player.day.people
    .or(player.day.props)
    .evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!));
  const lastPerson = Math.max(
    ...order.map((t, i) => (t.startsWith('button-townsperson') ? i : -1)),
  );
  const firstProp = order.findIndex((t) => t.startsWith('button-prop'));
  expect(lastPerson).toBeLessThan(firstProp);
  expect(order.filter((t) => t.startsWith('button-prop'))).toHaveLength(PROPS.length);
});

When(/^I (?:tap|have tapped) the fountain (\d+) times?$/, async ({ player }, n: string) => {
  for (let i = 0; i < Number(n); i++) await player.day.tapProp('fountain');
});

Then('the save says the wish is {word}', async ({ player }, state: string) => {
  if (state !== 'used' && state !== 'unused')
    throw new Error(`wish is "used" or "unused", not "${state}"`);
  expect((await player.readSave()).wishUsed).toBe(state === 'used');
});

Then('the wish reveals the trait the engine picks', async ({ player }) => {
  const { wished, who } = engineWish(player);
  await expect(player.day.wishToast).toContainText('A wish comes true!');
  await expect(player.day.wishToast).toContainText(
    copy.PERSONALITY_COPY[wished.mystery.personalities[who]!].reveal(engine.CHARACTERS[who].name),
  );
});

Then('the save holds the wish as the engine makes it', async ({ player }) => {
  const saved = await player.readSave();
  expect(saved.wishUsed).toBe(true);
  expect(saved.revealed).toEqual(engineWish(player).wished.revealed);
});

Given('I have made the fountain wish', async ({ player }) => {
  for (let i = 0; i < 3; i++) await player.day.tapProp('fountain');
  await expect(player.day.wishToast).toContainText('A wish comes true!');
  player.memo['afterWish'] = await player.readSave();
});

Then('the save has not changed since the wish', async ({ player }) => {
  expect(await player.readSave()).toEqual(player.memo['afterWish']);
});

Then('the notebook has a page for the person the wish revealed', async ({ player }) => {
  await expect(player.day.notebookItem('person', engineWish(player).who)).toBeVisible();
});

Then('the wish toast says {string}', async ({ player }, text: string) => {
  await expect(player.day.wishToast).toContainText(text);
});

Given(
  'the next game is drawn from the first seed with someone by the west tree on day 1',
  async ({ player }) => {
    let seed = 1;
    let who: TownsfolkId | undefined;
    for (; seed < 2000 && !who; seed++) {
      const spots = staging.spotsFor(seed, 1, engine.TOWNSFOLK);
      who = engine.TOWNSFOLK.find((id) => spots[id] === 'tree-west');
    }
    expect(who, 'a seed puts someone by the tree').toBeDefined();
    player.seed = seed - 1;
    player.memo['byTree'] = who;
  },
);

When('I tap where that person and the tree overlap', async ({ player, page }) => {
  const who = player.memo['byTree'] as TownsfolkId;
  const person = (await player.day.townsperson(who).boundingBox())!;
  const tree = (await player.day.prop('tree-1').boundingBox())!;
  const x0 = Math.max(person.x, tree.x);
  const x1 = Math.min(person.x + person.width, tree.x + tree.width);
  const y0 = Math.max(person.y, tree.y);
  const y1 = Math.min(person.y + person.height, tree.y + tree.height);
  expect(x1 - x0, 'the boxes overlap sideways').toBeGreaterThan(4);
  expect(y1 - y0, 'the boxes overlap up and down').toBeGreaterThan(4);
  const x = (x0 + x1) / 2;
  const y = (y0 + y1) / 2;
  const top = await browser.testIdAt(page, x, y);
  expect(top, 'the person is on top there').toBe(`button-townsperson-${who}`);
  await page.mouse.click(x, y);
});

Then('the conversation with that person opens', async ({ player }) => {
  await expect(player.day.dialogue).toBeVisible();
  await expect(player.day.townsperson(player.memo['byTree'] as string)).toHaveAttribute(
    'aria-pressed',
    'true',
  );
});

Then('the town shows the {string} effect', async ({ player }, name: string) => {
  await expect(player.day.world).toHaveAttribute('data-propfx', name);
});

When(
  'I tap each prop in turn, photographing its effect, then make the wish',
  async ({ player, page, $testInfo }) => {
    const attach = async (n: string, body: Buffer) => {
      await $testInfo.attach(n, { body, contentType: 'image/png' });
    };
    await effectShot(player, 'tree-2', 900, attach); // the first tree tap: a bird flies
    await effectShot(player, 'fountain', 300, attach);
    await effectShot(player, 'lighthouse', 450, attach);
    await effectShot(player, 'lamp-1', 200, attach);
    await effectShot(player, 'boat', 150, attach);
    // The wish: the third fountain tap of the day tosses a coin and names a trait.
    await player.day.tapProp('fountain');
    await page.clock.runFor(3_000);
    await player.day.tapProp('fountain');
    await expect(player.day.wishToast).toBeVisible();
    await page.clock.runFor(350);
    await attach('wish-toast', await page.screenshot());
  },
);

When(
  'I tap {string}, photographing its effect after {int} ms',
  async ({ player, $testInfo }, name: string, ms: number) => {
    await effectShot(player, name, ms, async (n, body) => {
      await $testInfo.attach(n, { body, contentType: 'image/png' });
    });
  },
);

Then(/^(\d+) pictures? of the effects? (?:is|are) attached$/, async ({ $testInfo }, n: string) => {
  // Each effect's end was checked as it was photographed (effectShot).
  expect($testInfo.attachments.filter((a) => a.contentType === 'image/png')).toHaveLength(
    Number(n),
  );
});
