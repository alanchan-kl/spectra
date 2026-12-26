import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const spectraRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../../..');

/**
 * Where the Lanternreach checkout lives: `LANTERNREACH_DIR`, or a sibling of spectra
 * (`../lanternreach`). CI checks the private game out there with a read-only token.
 */
export const GAME_DIR = path.resolve(
  process.env.LANTERNREACH_DIR?.trim() || path.join(spectraRoot, '../lanternreach'),
);

const ENGINE = path.join(GAME_DIR, 'src/engine/index.ts');

/** Fails at once, with one clear line, when the checkout is missing. */
export function assertGameDir(): void {
  if (!existsSync(ENGINE))
    throw new Error(
      `LANTERNREACH_DIR must point at a Lanternreach checkout (looked for ${ENGINE.replaceAll('\\', '/')})`,
    );
}
