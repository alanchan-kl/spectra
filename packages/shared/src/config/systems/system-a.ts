import type { SystemConfig } from '../types';

/**
 * System A — the API and performance demos, wired to public demo targets. Kept as examples of
 * those layers; the web and mobile layers test a real app (see `lanternreach.ts`).
 *
 *  - API         : JSONPlaceholder (public fake REST API)
 *  - Performance : k6 scenarios against the local mock server (packages/performance)
 */
const systemA: SystemConfig = {
  name: 'system-a',
  displayName: 'System A (demo)',
  layers: ['api', 'performance'],
  api: {
    dev: 'https://jsonplaceholder.typicode.com',
    staging: 'https://jsonplaceholder.typicode.com',
    prod: 'https://jsonplaceholder.typicode.com',
  },
};

export default systemA;
