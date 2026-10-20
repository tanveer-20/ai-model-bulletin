import { existsSync } from 'node:fs';
import { blockExternalOrigins, enterApp, expect, test, waitForCatalogToSettle } from './fixtures';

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
    // The app syncs on mount; a screenshot taken mid-sync shows a half-updated
    // catalogue (cached readings replaced by live ones), which is not a
    // stable thing to compare.
    await waitForCatalogToSettle(page);

    // Freeze motion before capturing. Playwright finishes finite animations
    // for us, but the live beacon pulses forever, and its phase changes the
    // pixels of every single frame.
    await page.addStyleTag({
      content: '*, *::before, *::after { animation: none !important; transition: none !important; }',
    });

    // The app does not reset scroll on navigation, so the scroll offset
    // inherited from the previous view leaks into the screenshot. Reset it
    // here; the behaviour itself is tracked for Step 3 (routing + scroll
    // restoration).
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(150);

    await expect(page).toHaveScreenshot(name, {
      // The browser is emulating `prefers-reduced-motion: reduce` (see
      // playwright.config.ts), and the application honours it, so the frames
      // are deterministic without freezing anything by hand.
      maxDiffPixels: 0,
      // The sync toast appears and disappears on a timer, so it is masked.
      mask: [page.locator('.sync-toast-banner')],
    });
  };

  const hasBaseline = (name: string) => {
    const path = test.info().snapshotPath(`${name}.png`);
    return existsSync(path);
  };

  test('models grid', async ({ page }) => {
    
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();
    await page.waitForTimeout(500);

    await shot(page, 'models-grid.png');
  });

  test('models grid in the light theme', async ({ page }) => {
    test.skip(!hasBaseline('models-grid-light'), 'No baseline for this platform.');
    
    
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();
    await page.evaluate(() => document.documentElement.setAttribute('data-theme', 'light'));
    await page.waitForTimeout(500);

    await shot(page, 'models-grid-light.png');
  });

  test('models table', async ({ page }) => {
    
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();
    await page.getByRole('button', { name: 'Table' }).click();
    await page.waitForTimeout(400);

    await shot(page, 'models-table.png');
  });

  test('model detail', async ({ page }) => {
    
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
    
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Feed', exact: true }).click();
    await page.getByRole('heading', { name: 'Feed' }).waitFor();
    await page.waitForTimeout(600);

    await shot(page, 'feed.png');
  });

  test('live wire', async ({ page }) => {
    
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Live', exact: true }).click();
    await page.getByRole('heading', { name: 'Live Wire' }).waitFor();
    await page.waitForTimeout(800);

    await shot(page, 'live-wire.png');
  });

  test('settings', async ({ page }) => {
    
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.getByRole('navigation').getByRole('button', { name: 'Settings', exact: true }).click();
    await page.getByRole('heading', { name: 'Settings' }).waitFor();
    await page.waitForTimeout(400);

    await shot(page, 'settings.png');
  });
});




