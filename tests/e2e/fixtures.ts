import { test as base, expect, type Page } from '@playwright/test';

/**
 * Errors that are expected in an offline / unconfigured environment.
 * The app is designed to degrade to bundled data when Supabase and the
 * public feeds are unreachable, and it reports that through the console.
 *
 * Everything NOT in this list fails the smoke test.
 */
const EXPECTED_CONSOLE_NOISE = [
  /placeholder\.supabase\.co/i,
  /Failed to load resource/i,
  /ERR_CONNECTION/i,
  /ERR_NAME_NOT_RESOLVED/i,
  /offline mode/i,
  /Error fetching Supabase models/i,
  /Error fetching Supabase knowledge posts/i,
  /OpenRouter fetch fallback/i,
  /Live news fetch fallback/i,
  /Hugging Face trending fetch fallback/i,
  /Error during daily sync/i,
];

/**
 * Third-party origins are blocked so that the rendered catalog is deterministic:
 * without this, the OpenRouter / Hugging Face responses change between runs and
 * visual snapshots become flaky.
 */
const BLOCKED_ORIGINS = [
  'https://openrouter.ai',
  'https://hn.algolia.com',
  'https://huggingface.co',
  'https://*.supabase.co',
  'https://fonts.googleapis.com',
  'https://fonts.gstatic.com',
];

export interface TestFixtures {
  consoleErrors: string[];
}

export const test = base.extend<TestFixtures>({
  consoleErrors: async ({ page }, provide) => {
    const errors: string[] = [];

    page.on('console', (message) => {
      if (message.type() === 'error') errors.push(message.text());
    });
    page.on('pageerror', (error) => {
      errors.push(`pageerror: ${error.message}`);
    });

    await provide(errors);
  },
});

export { expect };

/** Enter the app as a guest, without touching the real login flow. */
export async function enterApp(page: Page) {
  await page.addInitScript(() => {
    window.localStorage.setItem('aimb_entered', 'true');
  });

  // The knowledge feed shuffles its articles with Math.random(), which makes
  // every feed screenshot different. A seeded PRNG keeps the rendered order
  // stable between runs without changing the app's behaviour.
  await page.addInitScript(() => {
    let seed = 0x2f6e2b1;
    Math.random = () => {
      seed |= 0;
      seed = (seed + 0x6d2b79f5) | 0;
      let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  });
}

export async function blockExternalOrigins(page: Page) {
  for (const pattern of BLOCKED_ORIGINS) {
    await page.route(pattern, (route) => route.abort());
  }
}

export function isExpectedNoise(message: string) {
  return EXPECTED_CONSOLE_NOISE.some((pattern) => pattern.test(message));
}
