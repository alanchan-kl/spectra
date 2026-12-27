import { expect } from '@playwright/test';
import { test as bddTest, createBdd } from 'playwright-bdd';
import { epic, feature, parentSuite, story, subSuite, suite } from 'allure-js-commons';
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
  // The report reads by module. Behaviors: Module → Feature → Scenario (epic, feature, story).
  // Suites: Project → Module → Feature → Scenario, where Project is the project's
  // `metadata.reportName` (e.g. "Lanternreach · iPhone size (390×844)") and Module the feature
  // file's folder (projects/<p>/features/<module>/x.feature). playwright-bdd wraps each feature
  // in test.describe('<Feature>'). Without these, Suites shows the raw project name and the
  // generated spec file's path.
  _bddLabels: [
    async ({}, use, testInfo) => {
      const tp = testInfo.titlePath;
      const folder = /features[\\/]([^\\/]+)[\\/][^\\/]+\.feature/.exec(testInfo.file)?.[1];
      const module = folder ? folder[0]!.toUpperCase() + folder.slice(1) : 'General';
      const featureName = tp[tp.length - 2] ?? 'Unknown';
      await epic(module);
      await feature(featureName);
      await story(testInfo.title);
      await parentSuite(String(testInfo.project.metadata?.reportName ?? testInfo.project.name));
      await suite(module);
      await subSuite(featureName);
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
