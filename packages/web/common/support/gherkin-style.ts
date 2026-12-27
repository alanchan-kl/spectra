import { AstBuilder, GherkinClassicTokenMatcher, Parser } from '@cucumber/gherkin';
import { IdGenerator, type Background, type Scenario, type Step } from '@cucumber/messages';

/**
 * The Gherkin writing standard for every spectra project, as a check. Rules:
 *  1. A Feature has a tag and a user-story description: As a … / I want … / So that ….
 *  2. Steps run Given → When → Then. And/But continue the keyword above them and never start a
 *     scenario. No Given after When, no When after Then.
 *  3. Every scenario has exactly one When block (the behaviour under test; more actions of the
 *     same behaviour join it with And) and at least one Then. Given is optional.
 *  4. A Background holds Given steps only.
 *  5. Steps describe behaviour, not implementation: no "click", test ids, XPath, CSS or locators.
 *  6. Scenario names are unique in a feature, start with a capital and do not end with a full stop.
 * Exception to 3: a scenario tagged @journey (on itself, its Rule or its Feature) is a deliberate
 * end-to-end story and may have several When → Then pairs. Givens still come first, every When
 * block is followed by a Then, and a @journey with only one When is flagged (drop the tag).
 * Returns one message per violation, `file:line message`; an empty list means the file conforms.
 */
const IMPLEMENTATION_WORDS =
  /\b(click(?:s|ed)?|tap on|xpath|css|selector|locator|testid|data-testid|(?:button|input|label|text|section|row|item|list|panel|group|chip|tab|modal|menu|status|card|link|toggle|radio|checkbox|select)-[a-z0-9-]+)\b/gi;

type Kind = 'Given' | 'When' | 'Then';

function kindOf(step: Step, previous: Kind | null): Kind | 'Start-with-conjunction' | null {
  switch (step.keywordType) {
    case 'Context':
      return 'Given';
    case 'Action':
      return 'When';
    case 'Outcome':
      return 'Then';
    case 'Conjunction':
      return previous ?? 'Start-with-conjunction';
    default:
      return previous;
  }
}

export function lintFeature(text: string, file: string): string[] {
  const parser = new Parser(
    new AstBuilder(IdGenerator.incrementing()),
    new GherkinClassicTokenMatcher(),
  );
  const doc = parser.parse(text);
  const feature = doc.feature;
  const out: string[] = [];
  const at = (line: number, msg: string) => out.push(`${file}:${line} ${msg}`);
  if (!feature) return [`${file}:1 no Feature`];

  if (feature.tags.length === 0) at(feature.location.line, 'Feature has no tag');
  const desc = feature.description.replace(/\s+/g, ' ');
  if (!/\bAs an? .+\bI want .+\bSo that /i.test(desc))
    at(feature.location.line, 'Feature description must read: As a … / I want … / So that …');

  const checkSteps = (steps: readonly Step[]) => {
    for (const step of steps) {
      for (const m of step.text.matchAll(IMPLEMENTATION_WORDS))
        at(step.location.line, `step uses implementation word "${m[1]}": "${step.text}"`);
    }
  };

  const checkBackground = (bg: Background) => {
    let previous: Kind | null = null;
    for (const step of bg.steps) {
      const kind = kindOf(step, previous);
      if (kind !== 'Given') {
        at(step.location.line, 'Background must hold Given steps only');
        break;
      }
      previous = kind;
    }
    checkSteps(bg.steps);
  };

  const checkScenario = (sc: Scenario, names: Set<string>, inherited: readonly string[]) => {
    const journey = [...inherited, ...sc.tags.map((t) => t.name)].includes('@journey');
    const name = sc.name.trim();
    if (names.has(name)) at(sc.location.line, `duplicate scenario name "${name}"`);
    names.add(name);
    if (!/^[A-Z0-9]/.test(name))
      at(sc.location.line, `scenario name must start with a capital: "${name}"`);
    if (/\.$/.test(name))
      at(sc.location.line, `scenario name must not end with a full stop: "${name}"`);

    let previous: Kind | null = null;
    let whenBlocks = 0;
    let thens = 0;
    let awaitingThen = false;
    sc.steps.forEach((step, i) => {
      const kind = kindOf(step, previous);
      if (kind === 'Start-with-conjunction') {
        at(step.location.line, `"${name}" starts with "${step.keyword.trim()}"`);
        return;
      }
      if (kind === 'Given' && (previous === 'When' || previous === 'Then'))
        at(step.location.line, `"${name}": Given after ${previous}`);
      if (kind === 'When' && previous === 'Then' && !journey)
        at(step.location.line, `"${name}": When after Then`);
      if (kind === 'When' && previous !== 'When') {
        whenBlocks++;
        awaitingThen = true;
      }
      if (kind === 'Then') {
        thens++;
        awaitingThen = false;
      }
      if (i === 0 || kind !== null) previous = kind;
    });
    if (whenBlocks === 0) at(sc.location.line, `"${name}" has no When (the behaviour under test)`);
    if (whenBlocks > 1 && !journey)
      at(
        sc.location.line,
        `"${name}" has ${whenBlocks} When blocks: test one behaviour per scenario (or tag a deliberate end-to-end story @journey)`,
      );
    if (journey && whenBlocks === 1)
      at(sc.location.line, `"${name}" is tagged @journey but has one When block: drop the tag`);
    if (journey && awaitingThen && whenBlocks > 0)
      at(sc.location.line, `"${name}" ends with a When block with no Then`);
    if (thens === 0) at(sc.location.line, `"${name}" has no Then (the expected outcome)`);
    checkSteps(sc.steps);
  };

  const walk = (children: typeof feature.children, names: Set<string>, tags: readonly string[]) => {
    for (const child of children) {
      if (child.background) checkBackground(child.background);
      if (child.scenario) checkScenario(child.scenario, names, tags);
      if (child.rule)
        walk(child.rule.children, new Set(names), [...tags, ...child.rule.tags.map((t) => t.name)]);
    }
  };
  walk(
    feature.children,
    new Set(),
    feature.tags.map((t) => t.name),
  );
  return out;
}
