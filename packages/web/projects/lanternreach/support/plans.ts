/**
 * Scripted runs, ported from Lanternreach `e2e/support/plans.ts`. The engine is deterministic, so a
 * seed plus a policy pins down every whisper, hop, meter and ending. Scenarios replay a plan through
 * the real UI and compare what the screen and localStorage say with what this module computed
 * straight from the engine, so the UI cannot drift from the rules without a scenario going red.
 *
 * A replay makes exactly the calls the UI makes: begin the day, (wish), talk to the person Wren
 * whispers to, whisper, continue. So the saved state after each step is identical.
 */
import type { CardId, EndingId, GameState, Stage, TownsfolkId } from '@lanternreach/engine';
import type { Policy } from '@lanternreach/engine/policies';
import { engine, policies } from '../game';

const { advanceDay, beginDay, has, newGame, talk, whisper, wish } = engine;
export const { DETECTIVE, ORACLE, PASSIVE, POINTER } = policies;
export type { Policy };

export interface Step {
  day: number;
  target: TownsfolkId;
  card: CardId;
  /** Toss the fountain coin this morning (before talking to anyone). */
  wish: boolean;
}

export interface Replay {
  seed: number;
  steps: Step[];
  /** State right after each whisper (phase 'night', `lastNight` set). Index = day - 1. */
  afterWhisper: GameState[];
  /** State right after each "continue" (next day, or the ending). Index = day - 1. */
  afterContinue: GameState[];
  /** State right after each morning's "Begin the day" (and wish). Index = day - 1. */
  afterBegin: GameState[];
  final: GameState;
}

const LIES: [TownsfolkId, CardId][] = [
  ['pip', 'l-thief'],
  ['gus', 'l-ring'],
  ['mags', 'l-thief'],
  ['rosa', 'l-ring'],
];

/** A new lie every day (Pip is skipped on a day he is ill). */
export const LIES_ONLY: Policy = (s) => {
  const [target, card] = LIES[s.day - 1]!;
  return [policies.legalTargets(s).includes(target) ? target : 'gus', card];
};

export function replay(seed: number, policy: Policy, stage: Stage = 'full'): Replay {
  let s = newGame(seed, stage);
  const steps: Step[] = [];
  const afterWhisper: GameState[] = [];
  const afterContinue: GameState[] = [];
  const afterBegin: GameState[] = [];
  while (s.phase !== 'ended') {
    s = beginDay(s);
    let wished = false;
    if (policy.usesWish && !s.wishUsed && has(s, 'personalities')) {
      s = wish(s);
      wished = true;
    }
    afterBegin.push(s);
    const [target, card] = policy(s);
    steps.push({ day: s.day, target, card, wish: wished });
    if (s.mystery.hints[target]) s = talk(s, target); // the UI talks to anyone who has a hint
    s = whisper(s, target, card);
    afterWhisper.push(s);
    s = advanceDay(s);
    afterContinue.push(s);
  }
  return { seed, steps, afterWhisper, afterContinue, afterBegin, final: s };
}

export interface Scenario {
  name: string;
  seed: number;
  policy: Policy;
  /** What the engine is expected to produce, so a rebalance fails loudly instead of silently. */
  ending: EndingId;
  /** Days actually played (a catch can end the run before the last day). */
  days: number;
}

/** Seeds picked by scanning with each policy; the guard scenario in endings names a stale one. */
export const SCENARIOS: Scenario[] = [
  // Seed 4 has a stranger on Day 2 and Pip ill on Day 3, so it also exercises both in the UI.
  { name: 'truth', seed: 4, policy: ORACLE, ending: 'truth', days: 4 },
  { name: 'hollow', seed: 16, policy: LIES_ONLY, ending: 'hollow', days: 4 },
  { name: 'wedding', seed: 1, policy: PASSIVE, ending: 'wedding', days: 4 },
  { name: 'caught', seed: 1, policy: LIES_ONLY, ending: 'caught', days: 4 },
  { name: 'caught-early', seed: 12, policy: LIES_ONLY, ending: 'caught', days: 2 },
  // Added in spectra: a truth win with suspicion 2, so grade A (the truth run is quiet: grade S).
  { name: 'loud-truth', seed: 2, policy: ORACLE, ending: 'truth', days: 4 },
];

export function scenario(name: string): Scenario & { plan: Replay } {
  const sc = SCENARIOS.find((s) => s.name === name);
  if (!sc)
    throw new Error(`unknown run "${name}" (known: ${SCENARIOS.map((s) => s.name).join(', ')})`);
  return { ...sc, plan: replay(sc.seed, sc.policy) };
}

/** What a state looks like once it has been through JSON, which is how the store persists it. */
export function viaJson<T>(v: T): T {
  return JSON.parse(JSON.stringify(v)) as T;
}

/** The first DETECTIVE game that wins the truth: a careful full win with no lies. */
export function carefulWin(): Replay {
  for (let seed = 1; seed < 200; seed++) {
    const plan = replay(seed, DETECTIVE);
    if (plan.final.ending === 'truth') return plan;
  }
  throw new Error('no DETECTIVE truth seed below 200');
}
