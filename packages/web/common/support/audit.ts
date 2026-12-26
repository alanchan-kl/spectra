import type { Page } from '@playwright/test';

export interface Audit {
  /** The page can scroll sideways (what a user sees as horizontal overflow). */
  pageScrolls: boolean;
  /** Elements whose box sticks out of the viewport sideways (clipped by overflow: hidden). */
  outside: string[];
  /** Buttons and links smaller than the minimum tap target. */
  small: string[];
}

/** The smallest tap target, in CSS px (WCAG 2.5.5 / platform guidance). */
export const MIN_TARGET = 44;

export interface AuditOptions {
  minTarget?: number;
  /** CSS selectors whose subtrees are skipped (a canvas meant to bleed off screen, say). */
  ignore?: string[];
}

/**
 * Layout facts about whatever screen is showing. Runs in the page and returns plain data. An app
 * shell with `overflow: hidden` never scrolls sideways, so the `outside` list is what catches
 * content clipped at the edge.
 */
export async function auditScreen(page: Page, options: AuditOptions = {}): Promise<Audit> {
  const { minTarget = MIN_TARGET, ignore = [] } = options;
  return page.evaluate(
    ({ min, skip }) => {
      const vw = window.innerWidth;
      const name = (el: Element) =>
        el.getAttribute('data-testid') ?? `${el.tagName.toLowerCase()}.${el.className}`;
      const outside: string[] = [];
      const small: string[] = [];
      for (const el of document.querySelectorAll('body *')) {
        if (el.closest('script,style') || skip.some((sel) => el.closest(sel))) continue;
        const r = el.getBoundingClientRect();
        if (r.width <= 1 || r.height <= 1) continue; // hidden, or a visually-hidden label
        if (r.left < -0.5 || r.right > vw + 0.5)
          outside.push(`${name(el)} [${r.left}..${r.right}]`);
        if (el.matches('button, a[href], [role="button"]') && (r.width < min || r.height < min)) {
          small.push(`${name(el)} ${Math.round(r.width)}x${Math.round(r.height)}`);
        }
      }
      return { pageScrolls: document.documentElement.scrollWidth > vw, outside, small };
    },
    { min: minTarget, skip: ignore },
  );
}
