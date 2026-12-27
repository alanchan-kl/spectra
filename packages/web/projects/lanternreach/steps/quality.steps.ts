/**
 * Checks that hold across screens: layout fit, name plates, zoom, offline play, installing,
 * fonts, pixel scaling, and requests that leave the game.
 */
import { expect, type Page } from '@playwright/test';
import { Given, Then } from '../fixtures';
import * as browser from '../support/browser';

/** The web manifest the page links to (fails the step when it links none). */
async function manifestOf(page: Page) {
  const manifest = await browser.webManifest(page);
  expect(manifest, 'a manifest link').not.toBeNull();
  return manifest!;
}

Then('the page does not scroll sideways', async ({ page }) => {
  expect(await browser.sidewaysOverflow(page)).toBeLessThanOrEqual(0);
});

Then('double-tap zoom is off and pinch zoom is still allowed', async ({ page }) => {
  const touch = await browser.zoomSettings(page);
  expect(touch.touchAction).toBe('manipulation');
  expect(touch.viewport).not.toMatch(/user-scalable\s*=\s*no|maximum-scale\s*=\s*1\b/);
});

Then('my name plate reads "You", and Odo\'s and Pip\'s read their names', async ({ player }) => {
  await expect(player.day.namePlate('you')).toHaveText('You');
  await expect(player.day.namePlate('odo')).toHaveText('Odo');
  await expect(player.day.namePlate('pip')).toHaveText('Pip');
});

Then('at least {int} name plates are shown and none overlap', async ({ player }, min: number) => {
  const plates = await player.day.namePlates.evaluateAll((els) =>
    els.map((e) => ({
      id: e.textContent,
      ...e.getBoundingClientRect().toJSON(),
    })),
  );
  expect(plates.length).toBeGreaterThanOrEqual(min);
  const overlaps: string[] = [];
  for (const [i, a] of plates.entries())
    for (const b of plates.slice(i + 1))
      if (a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom)
        overlaps.push(`${a.id}/${b.id}`);
  expect(overlaps).toEqual([]);
});

Then('every screen I passed through fitted', async ({ player }) => {
  expect(player.layout.screens.length, 'screens checked').toBeGreaterThan(0);
  expect(player.layout.problems).toEqual([]);
});

Then('no name plate or tap target shows through the dialogue', async ({ player }) => {
  await expect(player.day.dialogue).toBeVisible();
  expect(await player.day.showingThroughDialogue()).toEqual([]);
});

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

Then('the portrait and the town are scaled pixel for pixel', async ({ player }) => {
  await expect(player.day.dialogue).toBeVisible();
  expect(await browser.imageRendering(player.day.portrait)).toMatch(/pixelated|crisp-edges/);
  expect(await browser.imageRendering(player.day.canvas)).toMatch(/pixelated|crisp-edges/);
});

Given('I have played once online until the game was stored offline', async ({ player, page }) => {
  // First load, then wait until the service worker is active (so its precache is done) and
  // controls this page.
  await player.startRun();
  await browser.serviceWorkerInControl(page);
  await player.returnToGame();
  await player.day.waitForTown();
});

Given('I have gone offline and returned to the game', async ({ player, context }) => {
  player.watchFailedRequests();
  await context.setOffline(true);
  await player.returnToGame();
  await expect(player.day.screen).toBeVisible();
});

Then('the {string} font is loaded', async ({ page }, family: string) => {
  expect((await browser.loadedFonts(page)).join()).toContain(family);
});

Then('no request failed while offline', async ({ player }) => {
  expect(player.failed, 'requests that failed while offline').toEqual([]);
});

Then('a service worker is active', async ({ page }) => {
  await browser.serviceWorkerReady(page);
});

Then('the manifest names {string} as a standalone app', async ({ page }, name: string) => {
  expect(await manifestOf(page)).toMatchObject({
    name,
    display: 'standalone',
  });
});

Then('the manifest has 192x192 and 512x512 icons', async ({ page }) => {
  const manifest = await manifestOf(page);
  expect(manifest.icons.map((i) => i.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
});
