import { expect } from '@playwright/test';
import { BasePage } from '../../../common/pages/base.page';

/** The Begin screen and the title behind it: the first things a player sees. */
export class TitlePage extends BasePage {
  async open(): Promise<void> {
    await this.goto('/');
    await expect(this.section('begin-screen')).toBeVisible();
  }

  async begin(): Promise<void> {
    await this.button('begin').click();
    await expect(this.section('begin-screen')).toHaveCount(0);
  }

  async expectShown(): Promise<void> {
    await expect(this.section('title-screen')).toBeVisible();
    await expect(this.button('start-game')).toBeVisible();
  }
}
