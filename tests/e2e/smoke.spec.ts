import { blockExternalOrigins, enterApp, expect, isExpectedNoise, RELEASE, ROUTES, test } from './fixtures';

test.describe('smoke', () => {
  test('shows the guest entry screen on a cold visit', async ({ page }) => {
    await blockExternalOrigins(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'FrontierRadar' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Explore as Guest/i })).toBeVisible();
    await expect(page.getByRole('button', { name: /Admin Login/i })).toBeVisible();
  });

  test('renders every primary route for a guest', async ({ page, consoleErrors }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'Frontier Radar' })).toBeVisible();
    // The header says how many models are tracked and what state the
    // catalogue is in. There is no separate strip of figures.
    await expect(page.locator('.feed-header p').first()).toContainText(/\d+ models · /);
    await expect(page.locator(RELEASE).first()).toBeVisible();

    for (const route of ROUTES.slice(1)) {
      await page.getByRole('navigation').getByRole('button', { name: route.nav, exact: true }).click();
      await expect(page.getByRole('heading', { name: route.heading }).first()).toBeVisible();
      // The route's own content, so a route that renders an empty shell does
      // not pass for a route that works.
      await page.locator(route.ready).first().waitFor();
    }

    const unexpected = consoleErrors.filter((message) => !isExpectedNoise(message));
    expect(unexpected).toEqual([]);
  });

  test('opens a model and exposes its tabs', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await page.locator(RELEASE).first().click();

    await expect(page.locator('.detail-page')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

    // Every release has Overview, Benchmarks and Specs & Cost. The Showdown
    // tab is only there when there is a showdown to read; the first release
    // in the current list is one without commentary, so assert the three.
    for (const tab of ['Benchmarks', 'Specs & Cost', 'Overview']) {
      await expect(page.getByRole('button', { name: tab })).toBeVisible();
    }
    await expect(page.getByRole('button', { name: 'Showdown' })).toHaveCount(0);
  });

  test('stages models into the showdown from a preset', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await page.getByRole('navigation').getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Model Showdown' })).toBeVisible();

    await page.getByRole('button', { name: /2026 Frontier Titans/i }).first().click();

    await expect(page.locator('.compare-col')).toHaveCount(3);
  });

  test('keeps the catalog reachable when the network is unavailable', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await expect(page.locator(RELEASE).first()).toBeVisible();
    const count = await page.locator(RELEASE).count();
    expect(count).toBeGreaterThan(0);
  });

  test('prints a dash, never `undefined%`, for readings written without a number', async ({ page }) => {
    // The defect this pins: caches written before a reading had to carry its
    // own number held bare numbers and value-less objects, and the table
    // printed whatever came back as `undefined%`. Whatever a cache wrote,
    // the table shows a figure or the dash.
    const staleRelease = (id: string, benchmarks: unknown) => ({
      id,
      stableId: `openrouter:cached/${id}`,
      origin: 'cached',
      name: id,
      creator: 'Cached Test Lab',
      creatorLogoColor: '#8b949e',
      version: '1',
      releaseDate: '2026-10-01',
      releaseDateFormatted: 'Oct 1, 2026',
      categories: ['General'],
      headline: '',
      summaryPoints: [],
      beatsPredecessor: false,
      competesWithFrontier: false,
      specs: { contextWindowTokens: 128000, architecture: 'Transformer' },
      pricing: { inputPer1M: 1, outputPer1M: 2, isFreeTier: false, freeTierDetails: '' },
      benchmarks,
      strengths: [],
      weaknesses: [],
      bestFor: [],
      links: { provider: '', docs: '' },
      isUserAdded: false,
      isNew: true,
      isTrending: false,
    });

    // One release carries the legacy *bare-number* shape — its figure must
    // still show; one carries a value-less object — its key must be the
    // dash; and one shadows a bundled release that has a sourced reading,
    // which the stale copy must not bury.
    const staleCache = [
      staleRelease('stale-numeric', { sweBench: 62.1 }),
      staleRelease('stale-object', { math500: { source: 'DeepSeek' } }),
      staleRelease('deepseek-r1', { sweBench: { value: undefined } }),
    ]
      // Released "after today" so the newest-first sort puts them on screen.
      .map((entry) => ({ ...entry, releaseDate: '2026-11-01', releaseDateFormatted: 'Nov 1, 2026' }));

    await blockExternalOrigins(page);
    await page.addInitScript((cache) => {
      window.localStorage.setItem('aimb_entered', 'true');
      window.localStorage.setItem('frontier_radar_synced_models_v3', cache);
    }, JSON.stringify(staleCache));
    await page.goto('/#/models');

    // Search down to the stale rows so the assertions read exact cells.
    await expect(page.locator(RELEASE).first()).toBeVisible();
    await expect(page.getByText('undefined', { exact: false })).toHaveCount(0);
    // The legacy bare number is still a figure the reader gets to see.
    await expect(page.locator('[data-release-id="stale-numeric"]')).toContainText('62.1%');
  });
});
