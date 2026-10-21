import { blockExternalOrigins, enterApp, expect, test } from './fixtures';

test.describe('the radar', () => {
  test('narrows the catalogue with the search box and says how many are showing', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();

    const count = page.locator('.radar-count');
    const before = await count.textContent();

    await page.getByLabel('Search the catalogue').fill('claude');

    await expect(count).not.toHaveText(before ?? '');
    await expect(page.locator('.model-intel-card').first()).toContainText('Claude');
  });

  test('opens the filters and narrows by category', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();

    await page.getByRole('button', { name: /Filters/ }).click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();

    await page.getByRole('button', { name: /^Open weight/ }).click();
    await expect(page.getByRole('button', { name: /Filters/ })).toContainText('1');

    const cards = page.locator('.model-intel-card');
    await expect(cards.first()).toBeVisible();
  });

  test('closes the filters with Escape', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();

    await page.getByRole('button', { name: /Filters/ }).click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Filters' })).toHaveCount(0);
  });

  test('clears the filters again', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();

    await page.getByRole('button', { name: /Filters/ }).click();
    await page.getByRole('button', { name: /^Reasoning/ }).click();
    await expect(page.getByRole('button', { name: /Filters/ })).toContainText('1');

    await page.getByRole('button', { name: 'Clear the filters' }).click();
    await expect(page.getByRole('button', { name: /Filters/ })).not.toContainText('1');
  });

  test('shows where a release came from', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator('.model-intel-card').first().waitFor();

    // Every card says whether its reading is live, cached or curated.
    const badges = page.locator('.model-intel-card .tag-badge.new');
    expect(await badges.count()).toBeGreaterThan(0);
  });
});
