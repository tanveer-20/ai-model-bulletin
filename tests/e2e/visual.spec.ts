import { existsSync } from 'node:fs';
import { blockExternalOrigins, enterApp, expect, test } from './fixtures';

/**
 * Visual regression snapshots.
 *
 * Baselines are platform-specific (Playwright suffixes them with the platform
 * and project, e.g. `-win32`), so a baseline generated on Windows cannot be
 * compared on Linux. The suite therefore:
 *   - runs in CI only for platforms that have a committed baseline;
 *   - skips (rather than fails) when the current platform has no baseline;
 *   - is always excluded from CI, where the runner platform is not the
 *     platform the baselines were captured on.
 *
 * Regenerate locally with `npm run e2e:update` after an intentional visual
 * change and commit the refreshed PNGs.
 */
test.describe('visual', () => {
  test.skip(!!process.env.CI, 'Visual snapshots are platform-specific; run them locally.');

  const shot = async (page: import('@playwright/test').Page, name: string) => {
    // The app does not reset scroll on navigation, so the scroll offset
    // inherited from the previous view leaks into the screenshot. Reset it
    // here; the behaviour itself is tracked for Step 3 (routing + scroll
    // restoration).
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);

    await expect(page).toHaveScreenshot(name, {
      animations: 'disabled',
      maxDiffPixelRatio: 0.02,
      mask: [page.locator('.sync-toast-banner')],
    });
  };

  const hasBaseline = (name: string) => {
    const path = test.info().snapshotPath(`${name}.png`);
    return existsSync(path);
  };

  test('models grid', async ({ page }) => {
    test.skip(!hasBaseline('models-grid'), 'No baseline for this platform.');
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();
    await page.waitForTimeout(500);

    await shot(page, 'models-grid.png');
  });

  test('models table', async ({ page }) => {
    test.skip(!hasBaseline('models-table'), 'No baseline for this platform.');
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();
    await page.getByRole('button', { name: 'Table' }).click();
    await page.waitForTimeout(400);

    await shot(page, 'models-table.png');
  });

  test('model detail', async ({ page }) => {
    test.skip(!hasBaseline('model-detail'), 'No baseline for this platform.');
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();
    await page.locator('.model-intel-card').first().click();
    await page.locator('.detail-page').waitFor();
    await page.waitForTimeout(400);

    await shot(page, 'model-detail.png');
  });

  test('compare showdown', async ({ page }) => {
    test.skip(!hasBaseline('compare-showdown'), 'No baseline for this platform.');
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Compare', exact: true }).click();
    await page.getByRole('heading', { name: 'Model Showdown' }).waitFor();
    await page.getByRole('button', { name: /2026 Frontier Titans/i }).first().click();
    await page.waitForTimeout(600);

    await shot(page, 'compare-showdown.png');
  });

  test('feed', async ({ page }) => {
    test.skip(!hasBaseline('feed'), 'No baseline for this platform.');
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Feed', exact: true }).click();
    await page.getByRole('heading', { name: 'Feed' }).waitFor();
    await page.waitForTimeout(600);

    await shot(page, 'feed.png');
  });

  test('live wire', async ({ page }) => {
    test.skip(!hasBaseline('live-wire'), 'No baseline for this platform.');
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Live', exact: true }).click();
    await page.getByRole('heading', { name: 'Live Wire' }).waitFor();
    await page.waitForTimeout(800);

    await shot(page, 'live-wire.png');
  });

  test('settings', async ({ page }) => {
    test.skip(!hasBaseline('settings'), 'No baseline for this platform.');
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('heading', { name: 'Settings' }).waitFor();
    await page.waitForTimeout(400);

    await shot(page, 'settings.png');
  });
});
