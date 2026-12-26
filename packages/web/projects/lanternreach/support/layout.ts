import type { Locator, Page } from '@playwright/test';
import { auditScreen, fullyInViewport, innerOverflow } from '../../../common/support/audit';

/**
 * Layout checks made while a step walks through several screens (every dialogue, every night,
 * every Journal tab). The walking step logs each screen; a Then step reads the problems, so a
 * scenario keeps one action block and still checks every screen it passed through.
 */
export class LayoutLog {
  readonly screens: string[] = [];
  readonly problems: string[] = [];

  constructor(private readonly page: Page) {}

  async check(
    screen: string,
    options: { onScreen?: Record<string, Locator>; uncut?: Locator } = {},
  ): Promise<void> {
    this.screens.push(screen);
    const a = await auditScreen(this.page, { ignore: ['.visually-hidden'] });
    if (a.pageScrolls) this.problems.push(`${screen}: page scrolls sideways`);
    for (const o of a.outside) this.problems.push(`${screen}: outside the viewport: ${o}`);
    for (const s of a.small) this.problems.push(`${screen}: tap target under 44px: ${s}`);
    for (const [name, target] of Object.entries(options.onScreen ?? {}))
      if (!(await fullyInViewport(target)))
        this.problems.push(`${screen}: ${name} not fully on screen`);
    if (options.uncut)
      for (const c of await innerOverflow(options.uncut))
        this.problems.push(`${screen}: cut off: ${c}`);
  }
}
