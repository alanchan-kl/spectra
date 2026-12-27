import { readFileSync } from 'node:fs';
import { expect } from '@playwright/test';
import { test } from './test';
import {
  buildCatalogue,
  catalogueFile,
  parseStepDefinitions,
  projectsWithFeatures,
  renderCatalogue,
} from '../common/support/step-catalogue';

const stepsFile = `
import { Given, Then, When } from '../fixtures';
Given('I have started a new game', async () => {});
When(
  'I play day {int} up to its night',
  async () => {},
);
Then('the ending is {string}', async () => {});
When(/^I (?:tap|have tapped) the fountain (\\d+) times?$/, async () => {});
Then('nobody uses this', async () => {});
`;

const feature = `@demo
Feature: Endings
  As a player
  I want an ending
  So that it ends

  Scenario Outline: The <run> run ends
    Given I have started a new game
    When I play day 1 up to its night
    Then the ending is "<ending>"

    Examples: <run>
      | run   | ending |
      | truth | truth  |
      | wed   | wed    |

  Scenario: The fountain
    When I tap the fountain 3 times
`;

test.describe('Step catalogue', () => {
  test('reads every definition: one-line, multi-line and regex, with its line', () => {
    const defs = parseStepDefinitions(stepsFile, 'steps/game.steps.ts');
    expect(defs.map((d) => [d.keyword, d.pattern, d.line])).toEqual([
      ['Given', 'I have started a new game', 3],
      ['When', 'I play day {int} up to its night', 4],
      ['Then', 'the ending is {string}', 8],
      ['When', '/^I (?:tap|have tapped) the fountain (\\d+) times?$/', 9],
      ['Then', 'nobody uses this', 10],
    ]);
  });

  test('counts each use, outline rows included, and names the features', () => {
    const cat = buildCatalogue(parseStepDefinitions(stepsFile, 'steps/game.steps.ts'), [
      { file: 'features/endings/endings.feature', text: feature },
    ]);
    const uses = Object.fromEntries(cat.steps.map((s) => [s.pattern, s.uses]));
    expect(uses['I have started a new game']).toBe(2);
    expect(uses['the ending is {string}']).toBe(2);
    expect(uses['/^I (?:tap|have tapped) the fountain (\\d+) times?$/']).toBe(1);
    expect(uses['nobody uses this']).toBe(0);
    expect(cat.steps[0]!.features).toEqual(['endings/endings']);
    expect(cat.unmatched).toEqual([]);
  });

  test('renders one table per steps file, with sentence, uses and features', () => {
    const md = renderCatalogue(
      'demo',
      buildCatalogue(parseStepDefinitions(stepsFile, 'steps/game.steps.ts'), [
        { file: 'features/endings/endings.feature', text: feature },
      ]),
    );
    expect(md).toContain('## steps/game.steps.ts');
    expect(md).toContain('| Given | I have started a new game | 2 | endings/endings |');
    expect(md).toContain('| Then | nobody uses this | 0 | — |');
  });

  test("every project's STEPS.md is up to date (run: pnpm steps:catalogue)", () => {
    const projects = projectsWithFeatures();
    expect(projects.length).toBeGreaterThan(0);
    for (const p of projects) {
      const { markdown, catalogue } = catalogueFile(p);
      expect(catalogue.unmatched, `${p}: feature steps with no definition`).toEqual([]);
      expect(readFileSync(catalogue.path, 'utf8').replace(/\r\n/g, '\n'), p).toBe(markdown);
    }
  });
});
