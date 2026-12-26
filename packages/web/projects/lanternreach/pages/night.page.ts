import { BasePage } from '../../../common/pages/base.page';

/** The night: the rumour's hops through town, then Continue. */
export class NightPage extends BasePage {
  readonly screen = this.section('night-screen');
  readonly hops = this.all('row', 'hop-');

  async continue(): Promise<void> {
    await this.button('continue').click();
  }
}
