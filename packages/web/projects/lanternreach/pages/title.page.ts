import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../../../common/pages/base.page';

/** The Begin screen, the first-time question and the title: what a player sees on launch. */
export class TitlePage extends BasePage {
  readonly screen = this.section('title-screen');
  readonly beginScreen = this.section('begin-screen');
  readonly firstTime = this.section('first-time');
  readonly saveNotice = this.byId('status', 'save-notice');
  readonly soundToggle = this.button('toggle-sound');
  readonly howToPlay = this.byId('modal', 'how-to-play');

  /** Tap the full-screen Begin button (shown on every launch). */
  async begin(): Promise<void> {
    await this.button('begin').click();
    await expect(this.beginScreen).toHaveCount(0);
  }

  async expectShown(): Promise<void> {
    await expect(this.screen).toBeVisible();
    await expect(this.button('start-game')).toBeVisible();
  }

  async startGame(): Promise<void> {
    await this.button('start-game').click();
  }

  /** Answer the first-time question. */
  async choosePath(choice: 'Show me around' | 'I know the way'): Promise<void> {
    await expect(this.firstTime).toBeVisible();
    await expect(this.screen).toHaveCount(0);
    await this.button(choice === 'Show me around' ? 'show-me-around' : 'know-the-way').click();
  }

  async openHowToPlay(): Promise<void> {
    await this.button('how-to-play').click();
  }

  async openJournal(): Promise<void> {
    await this.button('journal').click();
  }

  get startButton(): Locator {
    return this.button('start-game');
  }
}
