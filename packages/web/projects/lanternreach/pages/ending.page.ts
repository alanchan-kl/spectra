import { BasePage } from '../../../common/pages/base.page';

/** The ending: which ending, the guided checklist and tip, the grade, Play again. */
export class EndingPage extends BasePage {
  readonly screen = this.section('ending-screen');
  readonly checklist = this.byId('list', 'ending-check');
  readonly checks = this.all('row', 'check-');
  readonly tip = this.text('ending-tip');
  readonly grade = this.text('grade');
  readonly title = this.byId('label', 'ending-title');
  readonly epilogueSection = this.section('epilogue');
  readonly epilogue = this.text('epilogue');
  readonly newEpilogue = this.byId('label', 'new-epilogue');
  readonly badgesEarned = this.byId('list', 'badges-earned');
  /** One row per badge earned in this game. */
  readonly badgeRows = this.all('row', 'badge-earned-');

  badgeEarned(id: string) {
    return this.row('badge-earned', id);
  }

  check(id: string) {
    return this.row('check', id);
  }

  async playAgain(): Promise<void> {
    await this.button('play-again').click();
  }
}
