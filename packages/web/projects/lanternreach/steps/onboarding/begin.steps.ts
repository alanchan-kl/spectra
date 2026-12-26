import { Given, Then, When } from '../../fixtures';

Given('I open the game for the first time', async ({ titlePage }) => {
  await titlePage.open();
});

When('I tap to begin', async ({ titlePage }) => {
  await titlePage.begin();
});

Then('the title screen is shown', async ({ titlePage }) => {
  await titlePage.expectShown();
});
