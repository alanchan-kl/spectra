import type { APIResponse } from '@playwright/test';
import { createBdd } from 'playwright-bdd';
import { test as base } from '../../common/fixtures/base';
import { PostsClient } from './api/posts.client';

/** Mutable per-scenario state for API steps (kept off module scope for safe parallelism). */
interface ApiWorld {
  lastResponse?: APIResponse;
}

interface DemoApiFixtures {
  postsClient: PostsClient;
  apiWorld: ApiWorld;
}

/** The API demo (jsonplaceholder): the common base plus its client. Never launches a browser. */
export const test = base.extend<DemoApiFixtures>({
  postsClient: async ({ request }, use) => {
    await use(new PostsClient(request));
  },
  apiWorld: async ({}, use) => {
    await use({});
  },
});

export const { Given, When, Then } = createBdd(test);
