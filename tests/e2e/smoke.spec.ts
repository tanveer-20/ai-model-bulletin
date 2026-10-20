import { blockExternalOrigins, enterApp, expect, isExpectedNoise, test } from './fixtures';

const ROUTES = [
  { name: 'models', heading: 'Frontier Radar', nav: 'Models' },
  { name: 'feed', heading: 'Feed', nav: 'Feed' },
  { name: 'compare', heading: 'Model Showdown', nav: 'Compare' },
  { name: 'live', heading: 'Live Wire', nav: 'Live' },
  { name: 'settings', heading: 'Settings', nav: 'Settings' },
];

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
    await expect(page.locator('.telemetry-strip')).toBeVisible();
    await expect(page.locator('.model-intel-card').first()).toBeVisible();

    for (const route of ROUTES.slice(1)) {
      await page.getByRole('navigation').getByRole('button', { name: route.nav, exact: true }).click();
      await expect(page.getByRole('heading', { name: route.heading })).toBeVisible();
    }

    const unexpected = consoleErrors.filter((message) => !isExpectedNoise(message));
    expect(unexpected).toEqual([]);
  });

  test('opens a model dossier and exposes its tabs', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await page.locator('.model-intel-card').first().click();

    await expect(page.locator('.detail-page')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back' })).toBeVisible();

    for (const tab of ['Benchmarks', 'Showdown', 'Specs & Cost', 'Overview']) {
      await expect(page.getByRole('button', { name: tab })).toBeVisible();
    }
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

    await expect(page.locator('.model-intel-card').first()).toBeVisible();
    const count = await page.locator('.model-intel-card').count();
    expect(count).toBeGreaterThan(0);
  });
});
