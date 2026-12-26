import { expect } from '@playwright/test';
import { BasePage } from '../../../common/pages/base.page';

/** The in-game menu (the How to play sheet opened from the HUD). */
export class MenuPage extends BasePage {
  readonly pathToggle = this.button('toggle-path');

  async open(): Promise<void> {
    await this.button('menu').click();
  }

  async close(): Promise<void> {
    await this.button('close-modal').click();
  }

  /** Flip the path switch, checking it reads `from` before and `to` after. */
  async switchPath(from: string, to: string): Promise<void> {
    await expect(this.pathToggle).toHaveText(new RegExp(from));
    await this.pathToggle.click();
    await expect(this.pathToggle).toHaveText(new RegExp(to));
  }

  async startOver(): Promise<void> {
    await this.button('start-over').click();
  }
}
