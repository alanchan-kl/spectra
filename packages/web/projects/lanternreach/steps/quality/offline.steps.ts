import { expect } from '@playwright/test';
import { Given, Then } from '../../fixtures';

Given('I have played once online until the game was stored offline', async ({ player, page }) => {
  // First load, then wait until the service worker is active (so its precache is done) and
  // controls this page.
  await player.startRun();
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await player.returnToGame();
  await expect(player.day.world).toHaveAttribute('data-status', 'ready');
});

Given('I have gone offline and returned to the game', async ({ player, context }) => {
  player.watchFailedRequests();
  await context.setOffline(true);
  await player.returnToGame();
  await expect(player.day.screen).toBeVisible();
});

Then('the town has been drawn', async ({ player }) => {
  await expect(player.day.world).toHaveAttribute('data-status', 'ready');
});

Then('the {string} font is loaded', async ({ page }, family: string) => {
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
  });
  expect(fonts.join()).toContain(family);
});

Then('no request failed while offline', async ({ player }) => {
  expect(player.failed, 'requests that failed while offline').toEqual([]);
});

Then('a service worker is active', async ({ page }) => {
  await page.evaluate(() => navigator.serviceWorker.ready);
});

Then('the manifest names {string} as a standalone app', async ({ page }, name: string) => {
  expect(await readManifest(page)).toMatchObject({ name, display: 'standalone' });
});

Then('the manifest has 192x192 and 512x512 icons', async ({ page }) => {
  const manifest = await readManifest(page);
  expect(manifest.icons.map((i) => i.sizes)).toEqual(
    expect.arrayContaining(['192x192', '512x512']),
  );
});

async function readManifest(
  page: import('@playwright/test').Page,
): Promise<{ name: string; display: string; icons: { sizes: string }[] }> {
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  expect(href, 'a manifest link').not.toBeNull();
  return (await page.request.get(href!)).json();
}
