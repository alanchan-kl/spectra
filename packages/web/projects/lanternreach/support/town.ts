import type { EventId, GameState } from '@lanternreach/engine';
import type { Page } from '@playwright/test';
import { engine } from '../game';

/** The first seed (and day) whose drawn mystery has this event; Day 1 is always calm. */
export function stateFor(event: EventId): GameState {
  if (event === 'calm') return engine.newGame(1);
  for (let seed = 1; seed < 5000; seed++) {
    const g = engine.newGame(seed);
    const i = g.mystery.events.indexOf(event);
    if (i < 1) continue;
    // A moved-up wedding only holds when tonight can still win the truth (R14): the proof found
    // and Doubt near 100%. Otherwise it turns quiet.
    if (event === 'moved-up')
      return { ...g, day: i + 1, doubt: 90, cluesFound: [engine.proofCard(g.mystery.secret)] };
    return { ...g, day: i + 1 };
  }
  throw new Error(`no seed draws ${event}`);
}

export interface PatrolRecord {
  moved: boolean;
  stale: number;
  strolls: number;
}

/**
 * Record, from now on, whether Bram's button ever exists while he walks his patrol, and how many
 * times the stroll flag goes up (only the morning stroll may raise it).
 */
export async function watchPatrol(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __patrol: PatrolRecord };
    w.__patrol = { moved: false, stale: 0, strolls: 0 };
    let lastStroll = '';
    const check = () => {
      const el = document.querySelector<HTMLElement>('[data-testid="section-world"]');
      if (!el) return;
      const stroll = el.dataset['stroll'] ?? '';
      if (stroll === 'walking' && lastStroll !== 'walking') w.__patrol.strolls++;
      lastStroll = stroll;
      if (el.dataset['patrol'] !== 'moving') return;
      w.__patrol.moved = true;
      if (document.querySelector('[data-testid="button-townsperson-bram"]')) w.__patrol.stale++;
    };
    new MutationObserver(check).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-stroll', 'data-patrol'],
    });
  });
}

export async function patrolRecord(page: Page): Promise<PatrolRecord> {
  return page.evaluate(() => (window as unknown as { __patrol: PatrolRecord }).__patrol);
}
