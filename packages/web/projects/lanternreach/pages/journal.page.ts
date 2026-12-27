import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../../../common/pages/base.page';

export type JournalTab = 'epilogues' | 'badges' | 'records';

/** The Journal: epilogues, badges and records (secrets, endings, best grade, games played). */
export class JournalPage extends BasePage {
  readonly screen = this.section('journal-screen');
  readonly best = this.text('journal-best');
  readonly played = this.text('journal-played');
  readonly closeButton = this.button('close-journal');

  async open(): Promise<void> {
    await this.button('journal').click();
    await expect(this.screen).toBeVisible();
  }

  async close(): Promise<void> {
    await this.closeButton.click();
  }

  tab(name: JournalTab): Locator {
    return this.byId('tab', `journal-${name}`);
  }

  /** The content shown for a tab. */
  panel(name: JournalTab): Locator {
    return this.byId('panel', `journal-${name}`);
  }

  async openTab(name: JournalTab): Promise<void> {
    await this.tab(name).click();
  }

  secret(id: string): Locator {
    return this.byId('item', `journal-secret-${id}`);
  }

  ending(id: string): Locator {
    return this.byId('item', `journal-ending-${id}`);
  }

  badge(id: string): Locator {
    return this.byId('item', `journal-badge-${id}`);
  }

  epilogueRow(secret: string, ending: string): Locator {
    return this.button(`epilogue-${secret}-${ending}`);
  }

  epilogueText(secret: string, ending: string): Locator {
    return this.text(`journal-epilogue-${secret}-${ending}`);
  }
}
