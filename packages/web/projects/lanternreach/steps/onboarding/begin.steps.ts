import { Given, Then, When } from '../../fixtures';

Given('I open the game', async ({ player }) => {
  await player.open();
});

When('I tap to begin', async ({ player }) => {
  await player.title.begin();
});

Then('the title screen is shown', async ({ player }) => {
  await player.title.expectShown();
});
