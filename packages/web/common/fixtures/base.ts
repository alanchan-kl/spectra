import { expect } from '@playwright/test';
import { test as bddTest, createBdd } from 'playwright-bdd';
import { epic, feature, story } from 'allure-js-commons';
import { auditScreen, type Audit, type AuditOptions } from '../support/audit';

interface CommonFixtures {
  /**
   * How the common layout steps audit a screen. Projects override it to add their own options
   * (selectors to ignore), so common steps never name anything project-specific.
   */
  audit: (options?: AuditOptions) => Promise<Audit>;
  /** Auto fixture (no value): labels each scenario for the Allure Behaviors tab. */
  _bddLabels: void;
}

interface WebFixtures {
  /** Auto fixture (no value): fails the scenario on any uncaught error in the page. */
  _pageErrorGuard: void;
}

/**
 * The base test every project extends. It needs no browser, so API projects stay browser-free.
 * Common steps are bound to it; playwright-bdd runs them with the most specific test a feature's
 * steps use, so they work inside every project whose test extends this one.
 */
export const test = bddTest.extend<CommonFixtures>({
  audit: async ({ page }, use) => {
    await use((options) => auditScreen(page, options));
  },
  // Allure Behaviors reads as Module → Capability → Scenario: the feature file's folder is the
  // epic (projects/<p>/features/<module>/x.feature), the Feature the feature, the Scenario the
  // story. playwright-bdd wraps each feature in test.describe('<Feature>').
  _bddLabels: [
    async ({}, use, testInfo) => {
      const tp = testInfo.titlePath;
      const module = /features[\\/]([^\\/]+)[\\/][^\\/]+\.feature/.exec(testInfo.file)?.[1];
      if (module) await epic(module);
      await feature(tp.length >= 2 ? tp[tp.length - 2] : 'Unknown');
      await story(testInfo.title);
      await use();
    },
    { auto: true },
  ],
});

/** The base for browser projects: adds the page-error guard. */
export const webTest = test.extend<WebFixtures>({
  _pageErrorGuard: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (e) => errors.push(e.message));
      await use();
      expect(errors, 'uncaught page errors').toEqual([]);
    },
    { auto: true },
  ],
});

export const { Given, When, Then } = createBdd(test);
export { expect };
