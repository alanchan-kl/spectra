import { readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { expect } from '@playwright/test';
import { test } from './test';
import { lintFeature } from '../common/support/gherkin-style';

const feature = (body: string) => `@demo
Feature: Sample
  As a player
  I want something
  So that I benefit

${body}`;

test.describe('Gherkin writing standard', () => {
  test('a well-formed scenario passes', () => {
    const text = feature(`  Scenario: Reloading keeps the day
    Given a saved game on day 2
    And the morning card has been read
    When I reload the page
    Then I am on day 2
    And the meters are unchanged
`);
    expect(lintFeature(text, 'ok.feature')).toEqual([]);
  });

  test('Given is optional when a scenario needs no context', () => {
    const text = feature(`  Scenario: Fetch a post
    When I request post 1
    Then the response status is 200
`);
    expect(lintFeature(text, 'api.feature')).toEqual([]);
  });

  test('a scenario may not start with And or But', () => {
    const v = lintFeature(
      feature(`  Scenario: Bad start
    And a saved game
    When I reload the page
    Then I am on day 2
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/starts with "And"/);
  });

  test('keywords run Given, then When, then Then: no Given after When, no When after Then', () => {
    const v = lintFeature(
      feature(`  Scenario: Out of order
    When I reload the page
    Given a saved game
    Then I am on day 2
    When I reload again
    Then still day 2
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/Given after When/);
    expect(v.join('\n')).toMatch(/When after Then/);
  });

  test('every scenario has exactly one When block and at least one Then', () => {
    const v = lintFeature(
      feature(`  Scenario: No action
    Given a saved game
    Then I am on day 2

  Scenario: No outcome
    Given a saved game
    When I reload the page
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/No action.*no When/);
    expect(v.join('\n')).toMatch(/No outcome.*no Then/);
  });

  test('steps describe behaviour, not implementation', () => {
    const v = lintFeature(
      feature(`  Scenario: Leaky
    Given I open the app
    When I click the button-begin testid
    Then the xpath //div shows text
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/implementation word "click"/);
    expect(v.join('\n')).toMatch(/implementation word "button-begin"/);
    expect(v.join('\n')).toMatch(/implementation word "xpath"/);
  });

  test('a feature has a tag and an As a / I want / So that description', () => {
    const v = lintFeature(
      `Feature: Bare
  Scenario: One
    When I go
    Then it works
`,
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/Feature has no tag/);
    expect(v.join('\n')).toMatch(/As a .* I want .* So that/);
  });

  test('scenario names are unique, start with a capital and end without a full stop', () => {
    const v = lintFeature(
      feature(`  Scenario: same name
    When I go
    Then it works

  Scenario: same name
    When I go
    Then it works

  Scenario: Ends with a dot.
    When I go
    Then it works
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/duplicate scenario name "same name"/);
    expect(v.join('\n')).toMatch(/start with a capital/);
    expect(v.join('\n')).toMatch(/full stop/);
  });

  test('a Background holds Given steps only', () => {
    const v = lintFeature(
      feature(`  Background:
    Given a saved game
    When I reload the page

  Scenario: One
    When I go
    Then it works
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/Background.*Given steps only/);
  });

  test('a @journey scenario may have several When → Then pairs', () => {
    const text = feature(`  @journey
  Scenario: A whole day, checked at each stop
    Given a new game
    When I play day 1 up to its night
    Then the night screen is shown
    When I continue from the night
    Then I am on day 2 of 4
    And the save is on the day phase
`);
    expect(lintFeature(text, 'journey.feature')).toEqual([]);
  });

  test('without @journey the same scenario fails on its second When', () => {
    const v = lintFeature(
      feature(`  Scenario: A whole day
    Given a new game
    When I play day 1 up to its night
    Then the night screen is shown
    When I continue from the night
    Then I am on day 2 of 4
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/When after Then/);
    expect(v.join('\n')).toMatch(/2 When blocks/);
  });

  test('a @journey still keeps Givens first and ends every When with a Then', () => {
    const v = lintFeature(
      feature(`  @journey
  Scenario: Broken journey
    Given a new game
    When I play day 1 up to its night
    Then the night screen is shown
    Given a saved game
    When I continue from the night
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/Given after Then/);
    expect(v.join('\n')).toMatch(/When block with no Then/);
  });

  test('@journey on a single-behaviour scenario is flagged, so the tag stays rare', () => {
    const v = lintFeature(
      feature(`  @journey
  Scenario: Only one action
    Given a new game
    When I play day 1 up to its night
    Then the night screen is shown
`),
      'x.feature',
    );
    expect(v.join('\n')).toMatch(/@journey but has one When block/);
  });

  test('@journey on the Feature applies to its scenarios', () => {
    const text = `@demo @journey
Feature: Journeys
  As a player
  I want something
  So that I benefit

  Scenario: Two stops
    Given a new game
    When I play day 1 up to its night
    Then the night screen is shown
    When I continue from the night
    Then I am on day 2 of 4
`;
    expect(lintFeature(text, 'f.feature')).toEqual([]);
  });

  test('every feature file in every project meets the standard', () => {
    const files: string[] = [];
    const walk = (dir: string) => {
      for (const name of readdirSync(dir)) {
        const p = join(dir, name);
        if (statSync(p).isDirectory()) walk(p);
        else if (name.endsWith('.feature')) files.push(p);
      }
    };
    walk(join(dirname(fileURLToPath(import.meta.url)), '..', 'projects'));
    expect(files.length).toBeGreaterThan(0);
    const violations = files.flatMap((f) => lintFeature(readFileSync(f, 'utf8'), f));
    expect(violations).toEqual([]);
  });
});
