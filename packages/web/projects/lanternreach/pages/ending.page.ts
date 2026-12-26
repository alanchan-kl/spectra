import { BasePage } from '../../../common/pages/base.page';

/** The ending: which ending, the guided checklist and tip, the grade, Play again. */
export class EndingPage extends BasePage {
  readonly screen = this.section('ending-screen');
  readonly checklist = this.byId('list', 'ending-check');
  readonly checks = this.all('row', 'check-');
  readonly tip = this.text('ending-tip');
  readonly grade = this.text('grade');

  check(id: string) {
    return this.row('check', id);
  }

  async playAgain(): Promise<void> {
    await this.button('play-again').click();
  }
}
