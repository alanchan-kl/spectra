import { expect, type Page } from '@playwright/test';
import type { GameState } from '@lanternreach/engine';
import { DayPage } from '../pages/day.page';
import { EndingPage } from '../pages/ending.page';
import { MenuPage } from '../pages/menu.page';
import { NightPage } from '../pages/night.page';
import { TitlePage } from '../pages/title.page';
import type { Replay, Step } from './plans';

export const SAVE_KEY = 'lanternreach.save.v2';
export const PATH_KEY = 'lanternreach.path.v1';
export const JOURNAL_KEY = 'lanternreach.journal.v1';
export const SOUND_KEY = 'lanternreach.sound.v1';

/**
 * One player's session in one scenario: the screens, the run being followed and the flows that
 * cross screens (start a run, play a day, play to the ending). Given steps fill in what the
 * player knows (`fresh`, `seed`, `plan`) before the first page load; `prepare` applies it once.
 */
export class Player {
  readonly title: TitlePage;
  readonly day: DayPage;
  readonly night: NightPage;
  readonly ending: EndingPage;
  readonly menu: MenuPage;

  /** Never played: the first-time question is asked. Otherwise the full game is preset. */
  fresh = false;
  /** Pins the next new game (the store seeds runs from Math.random; nothing else reads it). */
  seed?: number;
  /** The run this scenario follows, computed from the engine. */
  plan?: Replay;
  /** Requests that failed since `watchFailedRequests` (offline play). */
  readonly failed: string[] = [];
  private prepared = false;

  constructor(readonly page: Page) {
    this.title = new TitlePage(page);
    this.day = new DayPage(page);
    this.night = new NightPage(page);
    this.ending = new EndingPage(page);
    this.menu = new MenuPage(page);
  }

  get run(): Replay {
    if (!this.plan) throw new Error('no run chosen: add a Given that picks one');
    return this.plan;
  }

  /** Applied before the first page load. */
  async prepare(): Promise<void> {
    if (this.prepared) return;
    this.prepared = true;
    if (!this.fresh)
      await this.page.addInitScript((key) => {
        if (localStorage.getItem(key) === null)
          localStorage.setItem(key, JSON.stringify({ mode: 'full', stage: 1, lastSeed: null }));
      }, PATH_KEY);
    if (this.seed !== undefined)
      await this.page.addInitScript((s) => {
        Math.random = () => s / 0x100000000;
      }, this.seed);
  }

  /** Load the app: the Begin screen. */
  async open(): Promise<void> {
    await this.prepare();
    await this.title.goto('/');
    await expect(this.title.beginScreen).toBeVisible();
  }

  async openTitle(): Promise<void> {
    await this.open();
    await this.title.begin();
    await expect(this.title.screen).toBeVisible();
  }

  /** Reload and tap Begin, as a returning player does. */
  async returnToGame(): Promise<void> {
    await this.page.reload();
    await this.title.begin();
  }

  async startRun(): Promise<void> {
    await this.openTitle();
    await this.title.startGame();
    await expect(this.day.screen).toBeVisible();
  }

  /** Play one day from its morning: begin, (wish), talk, whisper; ends on the night. */
  async playDay(step: Step): Promise<void> {
    await this.day.expectDay(step.day);
    await this.day.beginTheDay();
    await this.day.whisper(step);
    await expect(this.night.screen).toBeVisible();
  }

  async playToEnding(plan: Replay = this.run): Promise<void> {
    for (const step of plan.steps) {
      await this.playDay(step);
      await this.night.continue();
    }
    await expect(this.ending.screen).toBeVisible();
  }

  async storage(key: string): Promise<string | null> {
    return this.page.evaluate((k) => localStorage.getItem(k), key);
  }

  async setStorage(key: string, value: string): Promise<void> {
    await this.page.evaluate(([k, v]) => localStorage.setItem(k!, v!), [key, value]);
  }

  async readSave(): Promise<GameState> {
    const raw = await this.storage(SAVE_KEY);
    expect(raw, 'a save exists in localStorage').not.toBeNull();
    return JSON.parse(raw!) as GameState;
  }

  async readPath(): Promise<unknown> {
    return JSON.parse((await this.storage(PATH_KEY))!);
  }

  watchFailedRequests(): void {
    this.failed.length = 0;
    this.page.on('requestfailed', (r) => this.failed.push(r.url()));
  }
}
