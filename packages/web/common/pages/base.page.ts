import type { Locator, Page } from '@playwright/test';
import { anchoredXPath, idPrefix, marked, testId, type SelectorType } from '../selectors';

/**
 * Base for every page object, in every project. Locators come only from the selector standard
 * (`{type}-{name}` test ids, prism test-selectors), so page objects never hold raw testid strings
 * and never build an XPath longer than one hop. Project pages extend this and expose methods named
 * for what a user does.
 */
export abstract class BasePage {
  constructor(protected readonly page: Page) {}

  /** Navigate to a path relative to the project's configured baseURL. */
  async goto(path = '/'): Promise<void> {
    await this.page.goto(path);
  }

  /** The element with test id `{type}-{name}`. */
  byId(type: SelectorType, name: string): Locator {
    return this.page.getByTestId(testId(type, name));
  }

  button(name: string): Locator {
    return this.byId('button', name);
  }

  text(name: string): Locator {
    return this.byId('text', name);
  }

  section(name: string): Locator {
    return this.byId('section', name);
  }

  /** A row, optionally keyed: `row('hop', '3')` is `row-hop-3`. */
  row(name: string, key?: string | number): Locator {
    return this.byId('row', key === undefined ? name : `${name}-${key}`);
  }

  /** Every element of one kind, e.g. `all('row', 'hop-')`. */
  all(type: SelectorType, namePrefix: string): Locator {
    return this.page.locator(idPrefix(type, namePrefix));
  }

  /** Every test-id element whose `data-<attribute>` is `value`, e.g. `marked('pointer', 'true')`. */
  marked(attribute: string, value: string): Locator {
    return this.page.locator(marked(attribute, value));
  }

  /** An XPath anchored on a test id with at most one hop (see `anchoredXPath`). */
  xpath(type: SelectorType, name: string, hop?: string): Locator {
    return this.page.locator(`xpath=${anchoredXPath(type, name, hop)}`);
  }
}
