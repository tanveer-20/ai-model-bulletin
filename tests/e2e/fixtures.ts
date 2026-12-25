import { test as base, expect, type Page, type Route } from '@playwright/test';

/**
 * Shared e2e fixtures and the route table used by every spec.
 */

/**
 * Errors that are expected in an offline / unconfigured environment.
 *
 * The app degrades to bundled data when Supabase and the public feeds are
 * unreachable, and reports that through the console. The list is deliberately
 * narrow: a bare "Failed to load resource" is NOT allowed, because that would
 * hide a broken asset or chunk. Only resource failures with a concrete
 * network error code are tolerated.
 */
const EXPECTED_CONSOLE_NOISE = [
  /placeholder\.supabase\.co/i,
  /Failed to load resource: net::ERR_[A-Z_]+/i,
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
 *
 * The patterns end in `/**` on purpose. A bare origin such as
 * `https://openrouter.ai` matches only that exact URL, so the API call at
 * `https://openrouter.ai/api/v1/models` would still go out to the internet and
 * the count on the tab would change from one run to the next.
 */
const BLOCKED_ORIGINS = [
  'https://openrouter.ai/**',
  'https://hn.algolia.com/**',
  'https://huggingface.co/**',
  'https://*.supabase.co/**',
  'https://fonts.googleapis.com/**',
  'https://fonts.gstatic.com/**',
];

/**
 * Every primary route in the app, with the nav control that opens it and a
 * selector that only exists once the route has finished rendering its content.
 * The "ready" selector removes a race: without it the accessibility scan can
 * run against a half-rendered page and report a different violation count on
 * every run.
 */
/** A release in the list. */
export const RELEASE = '[data-release-id]';

export const ROUTES = [
  { name: 'models', nav: 'Models', heading: 'All releases', ready: RELEASE },
  { name: 'feed', nav: 'Feed', heading: 'Feed', ready: 'article' },
  { name: 'compare', nav: 'Compare', heading: 'Model Showdown', ready: 'button:has-text("Frontier Titans")' },
  { name: 'live', nav: 'Live', heading: 'Live Wire', ready: '.wire-source-note' },
  { name: 'settings', nav: 'Settings', heading: 'Settings', ready: '.settings-section' },
] as const;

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

/** Prepare the app for a repeatable run. There is no login wall to get past. */
export async function enterApp(page: Page) {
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

/** Choose the theme before the application loads. */
export async function setTheme(page: Page, theme: 'dark' | 'light') {
  await page.addInitScript((t) => {
    window.localStorage.setItem('frontier_radar_theme', t);
  }, theme);
}

/** Open a release from the list, by its place in it. */
export async function openRelease(page: Page, index = 0) {
  const name = page.locator(RELEASE).nth(index).locator('.row-open');
  await name.click();
  await expect(page.locator('.detail-page')).toBeVisible();
  return name;
}

/** Go down to the list. On a phone the sort and search bar waits for that. */
export async function goToList(page: Page) {
  await page.locator('#all-title').evaluate((heading) => heading.scrollIntoView({ behavior: 'instant' }));
  await page.getByRole('toolbar', { name: 'Sort and search' }).waitFor();
}

/** Search the catalogue. On a phone the field opens from its button. */
export async function searchFor(page: Page, query: string) {
  await goToList(page);
  await page.getByRole('search').getByRole('button', { name: 'Search', exact: true }).click();
  await page.getByLabel('Search the catalogue').fill(query);
}

export const json = (body: unknown) => (route: Route) =>
  route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });

export async function blockExternalOrigins(page: Page) {
  for (const pattern of BLOCKED_ORIGINS) {
    await page.route(pattern, (route) => route.abort());
  }
}

/**
 * Pin the clock.
 *
 * The interface shows the time of the last sync and the time a live source
 * was read. Those are wall clocks: they change from one run to the next, and a
 * snapshot taken a minute apart is a different picture. Masking them does not
 * help, because a masked box is painted over the element's own bounding box,
 * and text that follows a shorter time ends up a few pixels to the left.
 *
 * Fixing the clock makes every reading the same string, so the picture is the
 * same picture. The browser's time zone is already fixed to UTC in the
 * Playwright configuration, so the rendering does not depend on the machine.
 */
export async function freezeClock(page: Page) {
  await page.clock.setFixedTime(new Date('2026-10-21T09:30:00Z'));
}

export function isExpectedNoise(message: string) {
  return EXPECTED_CONSOLE_NOISE.some((pattern) => pattern.test(message));
}

/**
 * Wait until the catalogue stops changing.
 *
 * The app syncs on mount, and a sync replaces cached readings with live ones.
 * Screenshots and accessibility scans taken mid-sync therefore saw a
 * half-updated catalogue, which made both flaky. The count line reports the
 * tracked releases, so it is a good signal to watch.
 */
export async function waitForCatalogToSettle(page: Page, timeoutMs = 20_000) {
  const started = Date.now();
  let previous = '';
  let stableFor = 0;

  while (Date.now() - started < timeoutMs) {
    const signature = await page.evaluate(() => {
      const count = document.querySelector('#all-title + .count')?.textContent ?? '';
      const rows = document.querySelector('.rows')?.textContent ?? '';
      return `${count}|${rows}`;
    });

    stableFor = signature === previous ? stableFor + 1 : 0;
    previous = signature;

    if (stableFor >= 3) return;
    await page.waitForTimeout(250);
  }
}
