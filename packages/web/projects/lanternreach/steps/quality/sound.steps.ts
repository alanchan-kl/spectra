import { expect } from '@playwright/test';
import { Given, Then, When } from '../../fixtures';
import { SOUND_KEY } from '../../support/player';

When('I open How to play', async ({ player }) => {
  await player.title.openHowToPlay();
});

Given('I have opened How to play', async ({ player }) => {
  await player.title.openHowToPlay();
});

When('I turn the sound off', async ({ player }) => {
  await player.title.soundToggle.click();
});

Given('I have turned the sound off', async ({ player }) => {
  await player.title.soundToggle.click();
  await expect(player.title.soundToggle).toHaveText(/Off/);
});

Then('the sound switch reads {string} and is pressed', async ({ player }, label: string) => {
  await expect(player.title.soundToggle).toHaveText(new RegExp(label));
  await expect(player.title.soundToggle).toHaveAttribute('aria-pressed', 'true');
});

Then('the sound switch reads {string} and is not pressed', async ({ player }, label: string) => {
  await expect(player.title.soundToggle).toHaveText(new RegExp(label));
  await expect(player.title.soundToggle).toHaveAttribute('aria-pressed', 'false');
});

Then('the sound switch is at least {int}px tall', async ({ player }, min: number) => {
  const box = await player.title.soundToggle.boundingBox();
  expect(box!.height).toBeGreaterThanOrEqual(min);
});

Then('the sound choice is saved as {string}', async ({ player }, value: string) => {
  expect(await player.storage(SOUND_KEY)).toBe(value);
});
