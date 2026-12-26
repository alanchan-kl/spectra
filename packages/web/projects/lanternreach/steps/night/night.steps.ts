import { expect } from '@playwright/test';
import { copy, engine } from '../../game';
import { Given, Then, When } from '../../fixtures';
import { viaJson } from '../../support/plans';

// The night's timeline (NightScreen): first hop after 0.5 s, then one every 0.9 s; meters tween.
const LEAD_MS = 500;
const HOP_MS = 900;
const METER_MS = 450;
const SETTLE_MS = METER_MS + 50;

// A fake clock: the scenario advances the night's timeline, not wall time. No sleeps and no
// dependence on how loaded the machine is.

Given('the game clock is under test control', async ({ page }) => {
  await page.clock.install();
});

/**
 * The clock runs until the day has begun and the stroll is over (the stroll is driven by the
 * world's ticker, which a paused clock stops), then pauses just before the whisper.
 */
Given('I have begun day 1 and the clock is paused', async ({ player, page }) => {
  await expect(player.day.world).toHaveAttribute('data-status', 'ready');
  await player.day.expectDay(1);
  await player.day.beginTheDay();
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
});

When('I whisper as the run says on day {int}', async ({ player }, day: number) => {
  await player.whisper(player.run.steps[day - 1]!);
});

Given('I have whispered as the run says on day {int}', async ({ player }, day: number) => {
  await player.whisper(player.run.steps[day - 1]!);
});

Then('no hop is shown yet', async ({ player }) => {
  await expect(player.night.hops).toHaveCount(0);
});

Then(
  "as the night plays, each hop appears in engine order with the engine's words",
  async ({ player, page }) => {
    for (const [i, hop] of player.currentNight.hops.entries()) {
      await page.clock.fastForward(i === 0 ? LEAD_MS : HOP_MS);
      await expect(player.night.hops, `after hop ${i + 1} is due`).toHaveCount(i + 1);
      const row = player.night.hops.nth(i);
      await expect(row).toHaveAttribute('data-testid', `row-hop-${hop.to}`);
      await expect(row).toContainText(`uses ${engine.MOVES[hop.move].name}!`);
      await expect(row).toContainText(hop.text);
    }
  },
);

Then("the meters show the night's starting values", async ({ player }) => {
  const night = player.currentNight;
  expect(night.after.doubt, 'fixture: this night must change Doubt').not.toBe(night.before.doubt);
  await player.day.expectMeters(night.before);
});

Then(
  "as the night plays, the meters move one hop at a time to the night's result",
  async ({ player, page }) => {
    const night = player.currentNight;
    let { doubt, suspicion } = night.before;
    for (const [i, hop] of night.hops.entries()) {
      // Jump to hop i (fires its timer), then let the meter tween play frame by frame.
      await page.clock.fastForward(i === 0 ? LEAD_MS : HOP_MS - SETTLE_MS);
      await page.clock.runFor(SETTLE_MS);
      doubt += hop.doubtDelta;
      suspicion += hop.suspicionDelta;
      await player.day.expectMeters({ doubt, suspicion });
    }
    await player.day.expectMeters(night.after);
  },
);

Then("the save holds the engine's night, and the meters match it", async ({ player }) => {
  const save = await player.readSave();
  expect(save.lastNight).toEqual(viaJson(player.currentNight));
  await player.day.expectMeters({ doubt: save.doubt, suspicion: save.suspicion });
});

When('I ask to see the whole night before any hop is shown', async ({ player, page }) => {
  await expect(player.night.hops).toHaveCount(0);
  await player.night.skip.click();
  await page.clock.runFor(SETTLE_MS);
});

Then('every hop of the night is shown', async ({ player }) => {
  await expect(player.night.hops).toHaveCount(player.currentNight.hops.length);
});

Then('every hop of the night is shown at once', async ({ player }) => {
  // Well inside the 0.5 s lead-in of the animated version.
  await expect(player.night.hops).toHaveCount(player.currentNight.hops.length, { timeout: 400 });
});

Then('there is no button to show the whole night', async ({ player }) => {
  await expect(player.night.skip).toHaveCount(0);
});

Given('the first hop has been shown', async ({ player, page }) => {
  await page.clock.fastForward(LEAD_MS);
  await expect(player.night.hops).toHaveCount(1);
});

Then('no hop is animated', async ({ player }) => {
  expect(await player.night.hopAnimations()).toEqual(player.currentNight.hops.map(() => 'none'));
});

Then("the night's hops are animated", async ({ player }) => {
  await expect(player.night.hops.first()).toBeVisible();
  const names = await player.night.hopAnimations();
  expect(names.length).toBeGreaterThan(0);
  expect(names.every((n) => n !== 'none')).toBe(true);
});

// Every night agrees with the engine

When('I play the run to its ending, noting each night', async ({ player }) => {
  player.recordNights = true;
  await player.playToEnding();
});

Then("every night showed the engine's hops, meters and save", async ({ player }) => {
  expect(player.nights).toHaveLength(player.run.steps.length);
  for (const [i, seen] of player.nights.entries()) {
    const want = player.run.afterWhisper[i]!;
    expect(seen.hops, `night ${i + 1} hops`).toBe(want.lastNight!.hops.length);
    expect(seen.doubt, `night ${i + 1} doubt`).toContain(`${want.doubt}%`);
    expect(seen.suspicion, `night ${i + 1} suspicion`).toContain(`${want.suspicion}/5`);
    expect(seen.save, `night ${i + 1} save`).toEqual(viaJson(want));
  }
});

// Reveals

Then('the night shows the {string} chip once', async ({ player }, personality: string) => {
  await expect(player.night.personalityChip(personality)).toHaveCount(1);
});

Then('the night shows no {string} chip', async ({ player }, personality: string) => {
  await expect(player.night.personalityChip(personality)).toHaveCount(0);
});

Then("the blabbermouth's hop says {string}", async ({ player }, text: string) => {
  const hop = player.currentNight.hops.find((h) => h.personality === 'blabbermouth');
  expect(hop, 'fixture: this night reveals the blabbermouth').toBeDefined();
  await expect(player.night.hop(hop!.to)).toContainText(text);
});

Then(
  'the night shows an event chip for each hop the engine says the market changed',
  async ({ player }) => {
    const night = player.currentNight;
    const changed = night.hops.filter(
      (h) => h.event && copy.hopEventNote(h.event, night.hops.length),
    );
    await expect(player.night.eventChips).toHaveCount(changed.length);
  },
);

Then('the patrol hop shows the {string} chip', async ({ player }, text: string) => {
  const hop = player.currentNight.hops.find((h) => h.event === 'patrol');
  expect(hop, 'fixture: this night has a patrol hop').toBeDefined();
  await expect(player.night.hopEventChip(hop!.to)).toHaveText(text);
});
