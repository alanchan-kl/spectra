import { expect } from '@playwright/test';
import type { StageInput } from '@lanternreach/world/staging';
import { frame, staging } from '../game';
import type { DayPage } from '../pages/day.page';

/**
 * Every present townsperson's button sits over where they stand for this stage (no camera pan),
 * at least 44px each way. Positions come from the game's own staging and frame code.
 */
export async function expectTargetsAt(day: DayPage, stage: StageInput): Promise<void> {
  const page = day['page'];
  const view = page.viewportSize()!;
  const f = frame.computeFrame(view.width, view.height);
  const points = staging.standingPoints(stage);
  const { HIT } = staging;
  await expect(day.people).toHaveCount(stage.present.length);
  const origin = (await day.world.boundingBox())!;
  for (const id of stage.present) {
    const pt = points[id]!;
    const want = frame.toScreenRect(f, { x: pt.x + HIT.x, y: pt.y + HIT.y, w: HIT.w, h: HIT.h });
    const found = await day.townsperson(id).boundingBox();
    expect(found, `${id}'s button is shown`).not.toBeNull();
    const box = found!;
    expect(Math.abs(box.x - origin.x - want.left), `${id} left`).toBeLessThanOrEqual(1);
    expect(Math.abs(box.y - origin.y - want.top), `${id} top`).toBeLessThanOrEqual(1);
    expect(box.width, `${id} width`).toBeGreaterThanOrEqual(44);
    expect(box.height, `${id} height`).toBeGreaterThanOrEqual(44);
  }
}

/** Start recording whether any townsperson button exists while the town says people walk. */
export async function recordStroll(day: DayPage): Promise<void> {
  await day['page'].evaluate(() => {
    const w = window as unknown as { __stroll: { walked: boolean; targetsWhileWalking: number } };
    w.__stroll = { walked: false, targetsWhileWalking: 0 };
    const check = () => {
      const world = document.querySelector<HTMLElement>('[data-testid="section-world"]');
      if (world?.dataset['stroll'] !== 'walking') return;
      w.__stroll.walked = true;
      const n = document.querySelectorAll('[data-testid^="button-townsperson-"]').length;
      w.__stroll.targetsWhileWalking = Math.max(w.__stroll.targetsWhileWalking, n);
    };
    new MutationObserver(check).observe(document.body, {
      subtree: true,
      childList: true,
      attributes: true,
      attributeFilter: ['data-stroll'],
    });
  });
}

export async function strollRecord(
  day: DayPage,
): Promise<{ walked: boolean; targetsWhileWalking: number }> {
  return day['page'].evaluate(
    () =>
      (window as unknown as { __stroll: { walked: boolean; targetsWhileWalking: number } })
        .__stroll,
  );
}

/** One person's button sits over their feet at `p` (design px). */
export async function expectButtonAt(
  day: DayPage,
  id: string,
  p: { x: number; y: number },
): Promise<void> {
  const view = day['page'].viewportSize()!;
  const f = frame.computeFrame(view.width, view.height);
  const { HIT } = staging;
  const want = frame.toScreenRect(f, { x: p.x + HIT.x, y: p.y + HIT.y, w: HIT.w, h: HIT.h });
  const origin = (await day.world.boundingBox())!;
  const found = await day.townsperson(id).boundingBox();
  expect(found, `${id}'s button is shown`).not.toBeNull();
  const box = found!;
  expect(Math.abs(box.x - origin.x - want.left), `${id} left`).toBeLessThanOrEqual(1);
  expect(Math.abs(box.y - origin.y - want.top), `${id} top`).toBeLessThanOrEqual(1);
}
