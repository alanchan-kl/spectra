import { expect } from '@playwright/test';
import { testId } from '../selectors';
import { Then, When } from '../fixtures/base';
import { innerOverflow } from '../support/audit';

// Common steps: their wording makes sense for any app, and they hold no locators. Elements come
// from the selector standard; layout facts from the project's `audit` fixture.

Then('the screen fits without sideways scroll', async ({ audit }) => {
  const a = await audit();
  expect(a.pageScrolls, 'page scrolls sideways').toBe(false);
  expect(a.outside, 'elements outside the viewport').toEqual([]);
});

Then('every control is at least {int}px', async ({ audit }, min: number) => {
  const a = await audit({ minTarget: min });
  expect(a.small, `tap targets under ${min}px`).toEqual([]);
});

When('I reload the page', async ({ page }) => {
  await page.reload();
});

When('I go offline', async ({ context }) => {
  await context.setOffline(true);
});

Then('the {string} button is visible', async ({ page }, name: string) => {
  await expect(page.getByTestId(testId('button', name))).toBeVisible();
});

Then('the {string} button is fully on screen', async ({ page }, name: string) => {
  await expect(page.getByTestId(testId('button', name))).toBeInViewport({ ratio: 1 });
});

Then('nothing in the {string} section is cut off', async ({ page }, name: string) => {
  expect(
    await innerOverflow(page.getByTestId(testId('section', name))),
    `${name}: content wider than its box`,
  ).toEqual([]);
});
