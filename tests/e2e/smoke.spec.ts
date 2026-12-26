import {
  blockExternalOrigins,
  enterApp,
  expect,
  goToList,
  isExpectedNoise,
  openRelease,
  RELEASE,
  ROUTES,
  test,
} from './fixtures';

test.describe('smoke', () => {
  test('opens straight on the releases on a cold visit', async ({ page }) => {
    await blockExternalOrigins(page);
    await page.goto('/');

    const latest = await page.locator(RELEASE).first().locator('.row-open').textContent();
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(latest ?? '');
    await expect(page.getByRole('heading', { name: 'All releases' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Explore as Guest|Admin Login/i })).toHaveCount(0);
  });

  test('renders every primary route for a guest', async ({ page, consoleErrors }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await expect(page.getByRole('heading', { name: 'All releases' })).toBeVisible();
    // The line under the heading says how many releases are tracked and what
    // state the catalogue is in. There is no separate strip of figures.
    await expect(page.locator('#all-title + .count')).toContainText(/\d+ releases from \d+ labs\. \S/);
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

  test('opens a model and shows everything about it on one sheet', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await openRelease(page);

    const sheet = page.locator('.detail-page');
    await expect(sheet.getByRole('button', { name: 'Close', exact: true })).toBeVisible();

    // What used to be split over Overview, Benchmarks and Specs & Cost.
    for (const fact of ['Input, per 1M tokens', 'Output, per 1M tokens', 'Context window']) {
      await expect(sheet.locator('.facts').getByText(fact)).toBeVisible();
    }
    await expect(sheet.getByRole('heading', { name: 'Benchmarks' })).toBeAttached();

    // The comparison with its rivals is only there when somebody wrote one.
    // The newest release in the bundled list has no commentary.
    await expect(sheet.getByRole('heading', { name: 'Where it stands' })).toHaveCount(0);

    await page.goto('/#/models/gpt-5-6-sol');
    await expect(sheet.getByRole('heading', { name: 'Where it stands' })).toBeAttached();
  });

  test('gives every choice in a bar room around its label', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/#/compare');
    await page.getByRole('button', { name: /Frontier Titans/i }).click();
    await expect(page.locator('.app-nav-count')).toHaveText('3');

    /** The smallest gap between a label and the edge of its choice, over a whole bar. */
    const room = (bar: string) =>
      page.locator(`${bar} button`).evaluateAll((buttons) =>
        Math.min(
          ...buttons.flatMap((button) => {
            const box = button.getBoundingClientRect();
            return [...button.children, ...button.childNodes].flatMap((part) => {
              const range = document.createRange();
              range.selectNodeContents(part);
              const { left, right, width } = range.getBoundingClientRect();
              return width > 0 ? [left - box.left, box.right - right] : [];
            });
          })
        )
      );
    expect(await room('.app-nav')).toBeGreaterThanOrEqual(8);

    await page.goto('/#/models');
    await goToList(page);
    for (const order of [/^Price/, /^Context/, /^Score/, /^Newest/]) {
      await page.locator('.sort').getByRole('button', { name: order }).click();
      expect(await room('.sort'), String(order)).toBeGreaterThanOrEqual(6);
    }
  });

  test("opens a dropdown in the app's own style and works from the keyboard", async ({ page, isMobile }) => {
    test.skip(isMobile, "A touch device keeps the system's picker.");
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/#/settings');

    const often = page.getByRole('combobox', { name: 'How often to check' });
    await often.focus();
    await page.keyboard.press('Space');
    const hour = page.getByRole('option', { name: 'Every hour' });
    await expect(hour).toBeVisible();
    expect(await often.evaluate((select) => getComputedStyle(select, '::picker(select)').borderRadius)).toBe('16px');

    await page.keyboard.press('End');
    await page.keyboard.press('Enter');
    await expect(often).toHaveValue('60');
    await expect(hour).toBeHidden();
  });

  test('saves and compares a release from its sheet', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    const show = page.getByRole('combobox', { name: 'Show' });
    const savedCount = async () =>
      Number(/\((\d+)\)/.exec((await show.locator('option[value="saved"]').textContent()) ?? '')?.[1]);
    // A new reader starts with a few releases already saved.
    const before = await savedCount();

    const row = await openRelease(page, 1);
    const name = (await row.textContent()) ?? '';
    const sheet = page.locator('.detail-page');

    await sheet.getByRole('button', { name: 'Save', exact: true }).click();
    await expect(sheet.getByRole('button', { name: 'Saved', exact: true })).toHaveAttribute('aria-pressed', 'true');
    await sheet.getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(sheet.getByRole('button', { name: 'Comparing', exact: true })).toBeVisible();
    await sheet.getByRole('button', { name: 'Close', exact: true }).click();

    // The navigation says how many are waiting to be compared.
    await expect(page.locator('.app-nav-count')).toHaveText('1');

    expect(await savedCount()).toBe(before + 1);
    await show.selectOption('saved');
    await expect(page.locator(RELEASE)).toHaveCount(before + 1);
    await expect(page.locator(RELEASE).filter({ hasText: name })).toHaveCount(1);
  });

  for (const route of [
    ...ROUTES.map((r) => ({ path: `/#/${r.name}`, ready: r.ready })),
    { path: '/#/models/gpt-5-6-sol', ready: '.detail-page' },
  ]) {
    test(`${route.path} fits a 320px screen`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 700 });
      await blockExternalOrigins(page);
      await enterApp(page);
      await page.goto(route.path);
      await page.locator(route.ready).first().waitFor();

      // The page clips sideways overflow, which would hide the fault from the
      // measurement, so the clip is lifted first.
      await page.addStyleTag({ content: 'html, body { overflow-x: visible !important; }' });
      const spill = await page.evaluate(() => {
        // The width laid out to, which leaves out the strip kept for a scrollbar.
        const width = Math.floor(document.documentElement.getBoundingClientRect().width);
        const floating = [...document.querySelectorAll('nav.glass, .tools, .detail-page')].filter((el) => {
          const box = el.getBoundingClientRect();
          return box.width > 0 && (box.left < -1 || box.right > width + 1);
        });
        return { page: document.documentElement.scrollWidth - width, floating: floating.map((el) => el.className) };
      });
      expect(spill).toEqual({ page: 0, floating: [] });
    });
  }

  test('stages models into the showdown from a preset', async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');

    await page.getByRole('navigation').getByRole('button', { name: 'Compare', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Model Showdown' })).toBeVisible();

    await page
      .getByRole('button', { name: /Frontier Titans/i })
      .first()
      .click();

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

  test('says there is no score, never `undefined%`, for readings written without a number', async ({ page }) => {
    // The defect this pins: caches written before a reading had to carry its
    // own number held bare numbers and value-less objects, and the table
    // printed whatever came back as `undefined%`. Whatever a cache wrote,
    // the list shows a figure or says there is none.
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
    // still show; one carries a value-less object — it must
    // say there is no score; and one shadows a bundled release that has a sourced reading,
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
      window.localStorage.setItem('frontier_radar_synced_models_v3', cache);
    }, JSON.stringify(staleCache));
    await page.goto('/#/models');

    // Search down to the stale rows so the assertions read exact cells.
    await expect(page.locator(RELEASE).first()).toBeVisible();
    await expect(page.getByText('undefined', { exact: false })).toHaveCount(0);
    // The legacy bare number is still a figure the reader gets to see.
    await expect(page.locator('[data-release-id="stale-numeric"]')).toContainText('62.1%');
    await expect(page.locator('[data-release-id="stale-object"]')).toContainText('No score');
  });
});
