import { blockExternalOrigins, enterApp, expect, json, test } from './fixtures';

/**
 * The two reading surfaces: the Feed and the Live Wire.
 *
 * Both make claims about the world — that a piece of writing is from
 * somebody, that a number is current — so both are checked here.
 */

test.describe('the feed', () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/#/feed');
    await expect(page.locator('article').first()).toBeVisible();
  });

  test('credits the writing to FrontierRadar, not to the company it is about', async ({ page }) => {
    const article = page.locator('article').first();

    await expect(article.getByText('FrontierRadar Editorial').first()).toBeVisible();
    await expect(article.getByText('AI-generated').first()).toBeVisible();
  });

  test('does not attribute an article to a company or a person', async ({ page }) => {
    const article = page.locator('article').first();
    await article.getByRole('button', { name: 'Read article' }).click();
    const body = await article.innerText();

    expect(body).not.toContain('AWS Documentation');
    expect(body).not.toContain('Mozilla Web Docs');
  });

  test('keeps the article to a measure a person can read', async ({ page }) => {
    const article = page.locator('article').first();
    await article.getByRole('button', { name: 'Read article' }).click();

    // The summary, and the article it opens into.
    for (const text of ['.feed-summary', '.feed-full p']) {
      const paragraph = article.locator(`.feed-article-body ${text}`).first();
      await expect(paragraph).toBeVisible();

      const box = await paragraph.boundingBox();
      expect(box).not.toBeNull();
      // A line of text that runs the width of a 1400px screen cannot be read.
      // The column is capped at roughly seventy characters.
      expect(box!.width).toBeLessThan(620);
    }
  });

  test('offers a link to share and no dead "discuss" control', async ({ page }) => {
    const article = page.locator('article').first();

    await expect(article.getByRole('button', { name: 'Share' })).toBeVisible();
    await expect(article.getByRole('button', { name: 'Discuss' })).toHaveCount(0);
  });

  test('copies the link when the reader shares', async ({ page, context }) => {
    await context.grantPermissions(['clipboard-read', 'clipboard-write']);

    const article = page.locator('article').first();
    await article.getByRole('button', { name: 'Share' }).click();

    await expect(article.getByRole('button', { name: 'Copied' })).toBeVisible();

    const clipboard = await page.evaluate(() => navigator.clipboard.readText());
    expect(clipboard).toContain('#/feed');
  });
});

test.describe('the live wire', () => {
  const openRouterTab = /OpenRouter/;

  test.beforeEach(async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/#/live');
    await expect(page.locator('.wire-source-note')).toBeVisible();
  });

  test('says when a source could not be reached, and invents nothing in its place', async ({ page }) => {
    // Every source is unreachable in this environment, so no tab may call
    // itself live, and none may show entries as though it were.
    const badges = page.locator('.wire-status');
    await expect(badges).toHaveCount(3);
    for (const badge of await badges.all()) {
      await expect(badge).not.toHaveText('Reading');
      await expect(badge).toHaveText(/\S/);
      await expect(badge).not.toHaveText('Live');
    }

    await expect(page.locator('.wire-source-note')).toBeVisible();
    await expect(page.locator('.news-item-card')).toHaveCount(0);

    await page.getByRole('button', { name: openRouterTab }).click();
    await expect(page.locator('.wire-source-note')).toBeVisible();
    await expect(page.locator('.news-item-card')).toHaveCount(0);
  });

  test('shows the stories of a source that answers, and calls it live', async ({ page }) => {
    await page.route(
      'https://hn.algolia.com/**',
      json({
        hits: [
          {
            objectID: '1',
            title: 'A stub story',
            url: 'https://example.com/a',
            points: 3,
            num_comments: 1,
            created_at_i: 1_790_000_000,
          },
        ],
      })
    );
    await page.reload();

    await expect(page.locator('.news-item-card')).toHaveCount(1);
    await expect(page.locator('.news-item-card')).toContainText('A stub story');
    await expect(page.locator('.wire-status').first()).toHaveText('Live');
  });

  test('reveals the rest of a long catalogue on request', async ({ page }) => {
    // A catalogue of seventy-five models, served from a stub, so the
    // behaviour does not depend on what OpenRouter happens to return.
    await page.route(
      'https://openrouter.ai/api/v1/models',
      json({
        data: Array.from({ length: 75 }, (_, index) => ({
          id: `stub/model-${index}`,
          name: `Stub Model ${index}`,
          context_length: 128000,
          pricing: { prompt: '0.000001', completion: '0.000002' },
        })),
      })
    );

    await page.reload();
    await page.getByRole('button', { name: openRouterTab }).click();

    await expect(page.locator('.wire-window-count')).toHaveText('Showing 30 of 75');

    await page.getByRole('button', { name: /Show 30 more/ }).click();
    await expect(page.locator('.wire-window-count')).toHaveText('Showing 60 of 75');

    await page.getByRole('button', { name: /Show 15 more/ }).click();
    await expect(page.locator('.wire-window-count')).toHaveText('Showing all 75');
  });
});
