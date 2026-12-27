import { expect, type Locator } from '@playwright/test';
import { BasePage } from '../../../common/pages/base.page';
import { idPrefix } from '../../../common/selectors';
import type { Step } from '../support/plans';

export const DAYS = 4;

/** The day: HUD meters, the morning card, the town and the talk/whisper sheet. */
export class DayPage extends BasePage {
  readonly screen = this.section('day-screen');
  readonly day = this.byId('label', 'day');
  readonly doubt = this.byId('label', 'doubt');
  readonly suspicion = this.byId('label', 'suspicion');
  readonly doubtGoal = this.text('doubt-goal');
  readonly stageIntro = this.text('stage-intro');
  readonly eventCard = this.section('event-card');
  readonly world = this.section('world');
  readonly dialogue = this.section('dialogue');
  readonly pointerHint = this.text('pointer');
  readonly whisperButton = this.button('whisper');
  readonly leaveButton = this.button('leave');
  readonly closeNotebookButton = this.button('close-notebook');
  readonly wishButton = this.button('wish');
  /** The note that Pip is ill (day 3 of some seeds). */
  readonly pipIllNote = this.text('pip-ill');
  /** Everything carrying Wren's pointer (a state attribute on a test-id'd element). */
  readonly pointed = this.marked('pointer', 'true');
  /** The speaker's portrait in the open conversation, and the town's drawing surface. */
  readonly portrait = this.dialogue.locator('img').first();
  readonly canvas = this.world.locator('canvas').first();

  townsperson(id: string): Locator {
    return this.button(`townsperson-${id}`);
  }

  card(id: string): Locator {
    return this.button(`card-${id}`);
  }

  get lieCards(): Locator {
    return this.all('button', 'card-l-');
  }

  readonly hint = this.text('hint');
  readonly noHint = this.text('no-hint');
  readonly notebook = this.section('notebook');
  readonly people = this.all('button', 'townsperson-');
  readonly cards = this.all('button', 'card-');

  readonly wishToast = this.text('wish');
  readonly props = this.all('button', 'prop-');

  prop(name: string): Locator {
    return this.button(`prop-${name}`);
  }

  /** A `data-*` value the town reports about itself (event, dressing, patrol, ambient, propfx). */
  async worldData(key: string): Promise<string | undefined> {
    return this.world.evaluate((el, k) => (el as HTMLElement).dataset[k], key);
  }

  /** Where Bram's patrol is now, in design px. */
  async patrolPoint(): Promise<{ x: number; y: number }> {
    return this.world.evaluate((el) => {
      const d = (el as HTMLElement).dataset;
      return { x: Number(d['patrolX']), y: Number(d['patrolY']) };
    });
  }

  readonly namePlates = this.all('label', 'name-');

  namePlate(id: string): Locator {
    return this.byId('label', `name-${id}`);
  }

  /** Name plates and tap targets under the open dialogue whose centre shows through it. */
  async showingThroughDialogue(): Promise<string[]> {
    // Name plates, plus the tap targets over people and props.
    const targets = [
      idPrefix('label', 'name-'),
      idPrefix('button', 'townsperson-'),
      idPrefix('button', 'prop-'),
    ].join(', ');
    return this.dialogue.evaluate((panel, selector) => {
      const box = panel.getBoundingClientRect();
      const out: string[] = [];
      for (const el of document.querySelectorAll(selector)) {
        const r = el.getBoundingClientRect();
        const x = r.left + r.width / 2;
        const y = r.top + r.height / 2;
        if (x < box.left || x > box.right || y < box.top || y > box.bottom) continue;
        const top = document.elementFromPoint(x, y);
        if (top && !panel.contains(top)) out.push(el.getAttribute('data-testid') ?? 'target');
      }
      return out;
    }, targets);
  }

  async expectDay(day: number, of = DAYS): Promise<void> {
    await expect(this.day).toHaveText(`Day ${day} of ${of}`);
  }

  async leaveConversation(): Promise<void> {
    await this.leaveButton.click();
  }

  async openNotebook(): Promise<void> {
    await this.button('notebook').click();
    await expect(this.notebook).toBeVisible();
  }

  /** A notebook entry: `notebookItem('hint', 'rosa')` is `item-notebook-hint-rosa`. */
  notebookItem(kind: 'hint' | 'tip' | 'clue' | 'person', id: string): Locator {
    return this.byId('item', `notebook-${kind}-${id}`);
  }

  notebookItems(kind: 'hint' | 'tip' | 'clue'): Locator {
    return this.all('item', `notebook-${kind}-`);
  }

  async expectMeters(m: { doubt: number; suspicion: number }): Promise<void> {
    await expect(this.doubt).toContainText(`${m.doubt}%`);
    await expect(this.suspicion).toContainText(`${m.suspicion}/5`);
  }

  /** Tap "Begin the day" on the morning card, then wait for people to finish walking. */
  async beginTheDay(): Promise<void> {
    await expect(this.eventCard).toBeVisible();
    await this.button('begin-day').click();
    await expect(this.eventCard).toHaveCount(0);
    await this.waitForStroll();
  }

  /**
   * The town has loaded its sprites and drawn its first frame. Software WebGL under parallel load
   * can take far longer than the usual 10 s, so this allows the same 60 s as the stroll.
   */
  async waitForTown(): Promise<void> {
    await expect(this.world).toHaveAttribute('data-status', 'ready', { timeout: 60_000 });
  }

  /** Software WebGL on CI can draw ~1 frame a second, so the 3 s stroll may take far longer. */
  async waitForStroll(): Promise<void> {
    await expect(this.world).toHaveAttribute('data-stroll', 'done', { timeout: 60_000 });
  }

  /** Tap "Begin the day" and do not wait for the stroll (to watch it). */
  async tapBeginDay(): Promise<void> {
    await this.button('begin-day').click();
  }

  async talkTo(id: string): Promise<void> {
    await this.townsperson(id).click();
    await expect(this.dialogue).toBeVisible();
  }

  /** Talk, pick the card, whisper: the rest of a day once it has begun. */
  async whisper(step: Step): Promise<void> {
    if (step.wish) await this.makeWish();
    await this.talkTo(step.target);
    await expect(this.whisperButton).toBeDisabled();
    await this.card(step.card).click();
    await expect(this.card(step.card)).toHaveAttribute('aria-pressed', 'true');
    await this.whisperButton.click();
  }

  /**
   * Tap a scenery prop where a finger would: a point inside its button nothing else covers.
   * Falls back to the keyboard when the button is fully covered at this size.
   */
  async tapProp(name: string): Promise<'tap' | 'key'> {
    await this.waitForTown();
    const button = this.button(`prop-${name}`);
    const pt = await button.evaluate((el) => {
      const r = el.getBoundingClientRect();
      const steps = [0.5, 0.35, 0.65, 0.2, 0.8, 0.08, 0.92];
      for (const fy of steps)
        for (const fx of steps) {
          const x = r.left + r.width * fx;
          const y = r.top + r.height * fy;
          if (y < 0 || y > window.innerHeight || x < 0 || x > window.innerWidth) continue;
          if (document.elementFromPoint(x, y) === el) return { x, y };
        }
      return null;
    });
    if (pt) {
      await this.page.mouse.click(pt.x, pt.y);
      return 'tap';
    }
    await button.focus();
    await this.page.keyboard.press('Enter');
    return 'key';
  }

  /** The fountain wish: three taps on the fountain in one day. */
  async makeWish(): Promise<void> {
    for (let i = 0; i < 3; i++) await this.tapProp('fountain');
    await expect(this.text('wish')).toBeVisible();
  }
}
