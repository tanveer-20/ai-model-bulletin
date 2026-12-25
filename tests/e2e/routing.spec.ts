import { blockExternalOrigins, enterApp, expect, openRelease, RELEASE, test } from './fixtures';

test.describe('routing and the command palette', () => {
  test('opens a model from the radar and puts it in the address', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await openRelease(page);
    expect(page.url()).toContain('#/models/');
  });

  test('goes back to the radar with the browser back button', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await openRelease(page);

    await page.goBack();
    await expect(page.locator('.detail-page')).toHaveCount(0);
    await expect(page.locator(RELEASE).first()).toBeVisible();
  });

  test('opens a model directly from a link', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/#/models/gpt-5-6-sol');

    await expect(page.locator('.detail-page')).toBeVisible();
    await expect(page.getByRole('dialog', { name: 'GPT-5.6 Sol' })).toBeVisible();

    // There is no list to go back to in the history, so closing leads to it.
    await page.getByRole('button', { name: 'Close', exact: true }).click();
    await expect(page.locator('.detail-page')).toHaveCount(0);
    await expect(page.locator(RELEASE).first()).toBeVisible();
  });

  test('closes the sheet with Escape and returns to the row it came from', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    const row = await openRelease(page, 3);
    await page.keyboard.press('Escape');

    await expect(page.locator('.detail-page')).toHaveCount(0);
    await expect(row).toBeFocused();
    await expect(page).not.toHaveURL(/#\/models\/./);
  });

  test('keeps a destination across a reload', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/#/compare');

    await expect(page.getByRole('heading', { name: 'Model Showdown' })).toBeVisible();

    await page.reload();
    await expect(page.getByRole('heading', { name: 'Model Showdown' })).toBeVisible();
  });

  test('opens the command palette and finds a model', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();

    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();

    await page.getByLabel('Search models and commands').fill('claude fable');
    await page.keyboard.press('Enter');

    await expect(page.locator('.detail-page')).toBeVisible();
    await expect(page.locator('.detail-page #sheet-name')).toContainText('Claude Fable 5');
  });

  test('closes the command palette with Escape', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();

    await page.keyboard.press('Control+k');
    await expect(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page.getByRole('dialog', { name: 'Command palette' })).toHaveCount(0);
  });
});
