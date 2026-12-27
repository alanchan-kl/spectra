import { test as base } from '@playwright/test';
import { parentSuite, suite } from 'allure-js-commons';

/** What each self-check file guards, as the Allure Suites tab names it. */
const GUARDS: Record<string, string> = {
  'gherkin-style.test.ts': 'Feature files',
  'selectors.test.ts': 'Page objects',
  'step-catalogue.test.ts': 'Step files',
  'pages-dashboard.test.ts': 'Report site',
};

/**
 * Spectra's own checks, labelled for the report: Suites reads
 * "Spectra self-checks → Feature files / Page objects → <the standard> → test".
 */
export const test = base.extend<{ _reportLabels: void }>({
  _reportLabels: [
    async ({}, use, testInfo) => {
      const file = testInfo.file.replaceAll('\\', '/').split('/').pop() ?? '';
      await parentSuite(String(testInfo.project.metadata?.reportName ?? testInfo.project.name));
      await suite(GUARDS[file] ?? file);
      await use();
    },
    { auto: true },
  ],
});
