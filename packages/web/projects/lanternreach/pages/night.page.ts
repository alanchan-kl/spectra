import { BasePage } from '../../../common/pages/base.page';

/** The night: the rumour's hops through town, then Continue. */
export class NightPage extends BasePage {
  readonly screen = this.section('night-screen');
  readonly hops = this.all('row', 'hop-');

  readonly skip = this.button('skip-night');
  readonly continueButton = this.button('continue');
  readonly eventChips = this.byId('chip', 'event');

  hop(to: string) {
    return this.row('hop', to);
  }

  /** The event chip on one hop's row. */
  hopEventChip(to: string) {
    return this.hop(to).getByTestId('chip-event');
  }

  personalityChip(personality: string) {
    return this.byId('chip', `personality-${personality}`);
  }

  /** The CSS animation running on each hop row (`none` when still). */
  async hopAnimations(): Promise<string[]> {
    return this.hops.evaluateAll((rows) => rows.map((e) => getComputedStyle(e).animationName));
  }

  async continue(): Promise<void> {
    await this.continueButton.click();
  }
}
