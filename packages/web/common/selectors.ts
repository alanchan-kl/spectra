/**
 * The selector standard (prism `test-selectors` 0.14): every element a test touches carries
 * `data-testid="{type}-{name}"`, with the type from this fixed list. Page objects build every
 * locator through these helpers, so a prefix outside the standard, a raw testid string, or an
 * XPath longer than one hop cannot be written.
 */
export const SELECTOR_TYPES = [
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
] as const;

export type SelectorType = (typeof SELECTOR_TYPES)[number];

const KEBAB = /^[a-z0-9]+(-[a-z0-9]+)*$/;
const KEBAB_PREFIX = /^[a-z0-9]+(-[a-z0-9]+)*-?$/;

/** `{type}-{name}`; the name must be kebab-case (lowercase words joined by `-`). */
export function testId(type: SelectorType, name: string): string {
  if (!KEBAB.test(name)) throw new Error(`testid name must be kebab-case: "${name}"`);
  return `${type}-${name}`;
}

/** CSS for every element of one kind, e.g. `idPrefix('row', 'hop-')` → all `row-hop-*`. */
export function idPrefix(type: SelectorType, namePrefix: string): string {
  if (!KEBAB_PREFIX.test(namePrefix))
    throw new Error(`testid prefix must be kebab-case: "${namePrefix}"`);
  return `[data-testid^="${type}-${namePrefix}"]`;
}

/**
 * CSS for every test-id element carrying a state attribute, e.g. `marked('pointer', 'true')` →
 * `[data-testid][data-pointer="true"]`: for "whichever element is in this state" when the app
 * marks state with a `data-` attribute. Never a class or a style.
 */
export function marked(attribute: string, value: string): string {
  if (!KEBAB.test(attribute)) throw new Error(`data attribute must be kebab-case: "${attribute}"`);
  if (!/^[\w -]*$/.test(value)) throw new Error(`marked value must be a plain value: "${value}"`);
  return `[data-testid][data-${attribute}="${value}"]`;
}

/** Removes `[...]` predicates (nested ones too) so only the path steps are left. */
function stripPredicates(xpath: string): string {
  let out = '';
  let depth = 0;
  for (const ch of xpath) {
    if (ch === '[') depth++;
    else if (ch === ']') depth--;
    else if (depth === 0) out += ch;
  }
  return out;
}

/**
 * An XPath that starts from a testid and adds at most one hop: one axis step or one filter.
 * Rejects positions (`[2]`), `@class`, `@style` and a second step: needing one means the app
 * is missing an id, so add one there instead.
 */
export function anchoredXPath(type: SelectorType, name: string, hop = ''): string {
  const anchor = `//*[@data-testid='${testId(type, name)}']`;
  if (!hop) return anchor;
  if (/\[\s*\d/.test(hop)) throw new Error(`XPath hop must not use a position: "${hop}"`);
  if (/@class\b/.test(hop)) throw new Error(`XPath hop must not use @class: "${hop}"`);
  if (/@style\b/.test(hop)) throw new Error(`XPath hop must not use @style: "${hop}"`);
  const steps = stripPredicates(hop)
    .split(/\/\/?/)
    .filter((part) => part.trim() !== '');
  // Either a filter on the anchor itself (`[@data-ok='false']`) or one step (`/ancestor::li`).
  const oneHop = hop.startsWith('[')
    ? steps.length === 0
    : hop.startsWith('/') && steps.length === 1;
  if (!oneHop) throw new Error(`XPath hop must be one hop after the testid anchor: "${hop}"`);
  return anchor + hop;
}
