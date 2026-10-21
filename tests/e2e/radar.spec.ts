import { blockExternalOrigins, enterApp, expect, RELEASE, test } from './fixtures';

test.describe('the radar', () => {
  test('narrows the catalogue with the search box and says how many are showing', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();

    const count = page.locator('.radar-count');
    const before = await count.textContent();

    await page.getByLabel('Search the catalogue').fill('claude');

    await expect(count).not.toHaveText(before ?? '');
    await expect(page.locator(RELEASE).first()).toContainText('Claude');
  });

  test('opens the filters and narrows by category', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();

    await page.getByRole('button', { name: /Filters/ }).click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();

    await page.getByRole('button', { name: /^Open weight/ }).click();
    await expect(page.getByRole('button', { name: /Filters/ })).toContainText('1');

    const cards = page.locator(RELEASE);
    await expect(cards.first()).toBeVisible();
  });

  test('closes the filters with Escape', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();

    await page.getByRole('button', { name: /Filters/ }).click();
    await expect(page.getByRole('dialog', { name: 'Filters' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Filters' })).toHaveCount(0);
  });

  test('clears the filters again', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();

    await page.getByRole('button', { name: /Filters/ }).click();
    await page.getByRole('button', { name: /^Reasoning/ }).click();
    await expect(page.getByRole('button', { name: /Filters/ })).toContainText('1');

    await page.getByRole('button', { name: 'Clear the filters' }).click();
    await expect(page.getByRole('button', { name: /Filters/ })).not.toContainText('1');
  });

  test('says where the catalogue came from, once', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();

    // The state of the catalogue is stated in the header, rather than on
    // every row of the list.
    await expect(page.locator('.feed-header p').first()).toContainText(
      /Live reading|Cached reading|Curated catalogue/
    );
  });
});
