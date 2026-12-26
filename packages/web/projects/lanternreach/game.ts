import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { GAME_DIR, assertGameDir } from './game-dir';

/**
 * The only file that touches the game's source. Steps take expected values (cards, copy,
 * badges, ending rules) from the game itself, so a test never hard-codes what the engine
 * decides. Loaded from `GAME_DIR` at run time; types come from the default sibling checkout
 * through the `@lanternreach/*` alias in this folder's tsconfig.
 */
assertGameDir();

async function load<T>(rel: string): Promise<T> {
  return (await import(pathToFileURL(path.join(GAME_DIR, 'src', rel)).href)) as T;
}

export const engine = await load<typeof import('@lanternreach/engine')>('engine/index.ts');
export const policies =
  await load<typeof import('@lanternreach/engine/policies')>('engine/policies.ts');
export const copy = await load<typeof import('@lanternreach/app/copy')>('app/copy.ts');
export const badges = await load<typeof import('@lanternreach/app/badges')>('app/badges.ts');
export const store = await load<typeof import('@lanternreach/app/store')>('app/store.ts');
export const explain = await load<typeof import('@lanternreach/app/explain')>('app/explain.ts');

/** Where people stand and how the town is framed on screen (tap targets sit over them). */
export const frame = await load<typeof import('@lanternreach/world/frame')>('world/frame.ts');
export const staging = await load<typeof import('@lanternreach/world/staging')>('world/staging.ts');

export { GAME_DIR };
