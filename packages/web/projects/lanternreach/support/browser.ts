import type { Locator, Page } from '@playwright/test';

/**
 * Facts about the browser and the document as a whole, which no single screen's page object owns:
 * scrolling, zoom settings, fonts, the service worker, the web manifest, what is drawn at a point.
 * Steps call these instead of running page scripts themselves.
 */

/** How far the page overflows sideways, in px (0 or less: it fits). */
export function sidewaysOverflow(page: Page): Promise<number> {
  return page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
  );
}

/** The page's touch-action and the viewport meta's content (zoom behaviour on phones). */
export function zoomSettings(page: Page): Promise<{ touchAction: string; viewport: string }> {
  return page.evaluate(() => ({
    touchAction: getComputedStyle(document.documentElement).touchAction,
    viewport: document.querySelector('meta[name="viewport"]')?.getAttribute('content') ?? '',
  }));
}

/** The families of every font loaded, once the page's fonts have settled. */
export function loadedFonts(page: Page): Promise<string[]> {
  return page.evaluate(async () => {
    await document.fonts.ready;
    return [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family);
  });
}

/** Resolves once a service worker is active for the page. */
export async function serviceWorkerReady(page: Page): Promise<void> {
  await page.evaluate(() => navigator.serviceWorker.ready);
}

/** Waits until a service worker is active and controls the page (its precache is done). */
export async function serviceWorkerInControl(page: Page): Promise<void> {
  await serviceWorkerReady(page);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

/** The web manifest the page links to, or null when it links none. */
export async function webManifest(
  page: Page,
): Promise<{ name: string; display: string; icons: { sizes: string }[] } | null> {
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  return href ? (await page.request.get(href)).json() : null;
}

/** How an image or canvas is scaled (`pixelated` keeps pixel art crisp). */
export function imageRendering(target: Locator): Promise<string> {
  return target.evaluate((e) => getComputedStyle(e).imageRendering);
}

/** The test id of whatever is drawn on top at a point of the page. */
export function testIdAt(page: Page, x: number, y: number): Promise<string | null | undefined> {
  return page.evaluate(
    ([px, py]) => document.elementFromPoint(px!, py!)?.getAttribute('data-testid'),
    [x, y],
  );
}
