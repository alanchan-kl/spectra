/**
 * The parity check itself (plain Node: `node --test projects/lanternreach/parity.test.ts`).
 * Scenarios added in spectra, with no old test behind them, are listed in MAPPING.md with the old
 * file `(new)`: they must exist and sit in their module folder, but do not count towards N/T.
 */
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checkParity, parseMapping, type Listed } from './parity.ts';

const md = `
| Old file | Old test | Module | Scenario |
| --- | --- | --- | --- |
| full-run.spec.ts | truth: grade | endings | Endings › Grade › truth |
| (new) | a loud truth win shows grade A | endings | Endings › Grade › loud-truth |
`;
const scenario = (title: string, module = 'endings'): Listed => ({
  title,
  file: `projects/lanternreach/features/${module}/endings.feature`,
});

test('a scenario new in spectra is named by its (new) row and not counted as an old test', () => {
  const p = checkParity(parseMapping(md), [
    scenario('Endings › Grade › truth'),
    scenario('Endings › Grade › loud-truth'),
  ]);
  assert.deepEqual(p.problems, []);
  assert.equal(p.mapped, 1);
  assert.equal(p.total, 1);
  assert.equal(p.added, 1);
});

test('a (new) row whose scenario is missing fails by name', () => {
  const p = checkParity(parseMapping(md), [scenario('Endings › Grade › truth')]);
  assert.deepEqual(p.problems, [
    'no such scenario: Endings › Grade › loud-truth (row (new) | a loud truth win shows grade A)',
  ]);
});

test('a (new) row in the wrong module folder fails', () => {
  const p = checkParity(parseMapping(md), [
    scenario('Endings › Grade › truth'),
    scenario('Endings › Grade › loud-truth', 'journal'),
  ]);
  assert.equal(p.problems.length, 1);
  assert.match(p.problems[0]!, /^wrong module: Endings › Grade › loud-truth/);
});

test('an old test missing from the old suite is not required of a (new) row', () => {
  const old: Listed[] = [{ title: 'truth: grade', file: 'full-run.spec.ts' }];
  const p = checkParity(
    parseMapping(md),
    [scenario('Endings › Grade › truth'), scenario('Endings › Grade › loud-truth')],
    old,
  );
  assert.deepEqual(p.problems, []);
});
