import { expect } from '@playwright/test';
import { test } from './test';
import { SELECTOR_TYPES, anchoredXPath, idPrefix, marked, testId } from '../common/selectors';

// The prefix table of prism test-selectors 0.14, in table order. Keep in step with prism.
const PRISM_0_14 = [
  'button',
  'input',
  'label',
  'radio',
  'checkbox',
  'select',
  'toggle',
  'link',
  'tab',
  'modal',
  'menu',
  'status',
  'row',
  'card',
  'section',
  'text',
  'list',
  'item',
  'panel',
  'group',
  'chip',
];

test.describe('Selector standard', () => {
  test('SELECTOR_TYPES is the prism 0.14 prefix table, in order', () => {
    expect([...SELECTOR_TYPES]).toEqual(PRISM_0_14);
  });

  test('testId joins type and kebab-case name', () => {
    expect(testId('button', 'begin')).toBe('button-begin');
    expect(testId('row', 'hop-3')).toBe('row-hop-3');
  });

  test('testId rejects a name that is not kebab-case', () => {
    expect(() => testId('button', 'Begin')).toThrow();
    expect(() => testId('button', 'begin day')).toThrow();
    expect(() => testId('button', '')).toThrow();
  });

  test('idPrefix selects every element of one kind', () => {
    expect(idPrefix('row', 'hop-')).toBe('[data-testid^="row-hop-"]');
    expect(() => idPrefix('row', 'Hop')).toThrow();
  });

  test('anchoredXPath starts from the testid and allows one hop', () => {
    expect(anchoredXPath('list', 'ending-check', "//li[@data-ok='false']")).toBe(
      "//*[@data-testid='list-ending-check']//li[@data-ok='false']",
    );
    expect(anchoredXPath('label', 'doubt', '/ancestor::section')).toBe(
      "//*[@data-testid='label-doubt']/ancestor::section",
    );
    expect(anchoredXPath('button', 'begin')).toBe("//*[@data-testid='button-begin']");
    expect(anchoredXPath('button', 'townsperson-nell', "[@data-pointer='true']")).toBe(
      "//*[@data-testid='button-townsperson-nell'][@data-pointer='true']",
    );
  });

  test('anchoredXPath rejects positions, classes, styles and a second hop', () => {
    expect(() => anchoredXPath('list', 'x', '/li[2]')).toThrow(/position/);
    expect(() => anchoredXPath('list', 'x', "//li[@class='a']")).toThrow(/class/);
    expect(() => anchoredXPath('list', 'x', "//li[@style='a']")).toThrow(/style/);
    expect(() => anchoredXPath('label', 'x', '/ancestor::section/div')).toThrow(/one hop/);
    expect(() => anchoredXPath('list', 'x', "//li[@data-ok='a']//b")).toThrow(/one hop/);
    expect(() => anchoredXPath('list', 'x', "[@a='1']/li")).toThrow(/one hop/);
  });

  test('marked selects test-id elements by a data- state, never by class', () => {
    expect(marked('pointer', 'true')).toBe('[data-testid][data-pointer="true"]');
    expect(() => marked('Pointer', 'true')).toThrow(/kebab-case/);
    expect(() => marked('pointer', 'a"b')).toThrow(/plain value/);
  });
});
