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
});
