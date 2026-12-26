import type { SystemConfig } from '../types';

/**
 * Lanternreach — a pixel rumour game (Svelte + Pixi PWA, wrapped for Android with Capacitor).
 * The first real app under test. Web tests run against the game's production preview built from
 * a checkout (dev/staging) or the live site (prod); mobile tests install its debug APK.
 */
const lanternreach: SystemConfig = {
  name: 'lanternreach',
  displayName: 'Lanternreach',
  layers: ['web', 'mobile'],
  web: {
    dev: 'http://localhost:4173',
    staging: 'http://localhost:4173',
    prod: 'https://lanternreach.alanckl.com',
  },
  mobile: {
    android: 'app.lanternreach.game',
  },
};

export default lanternreach;
