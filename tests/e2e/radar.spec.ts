import { blockExternalOrigins, enterApp, expect, goToList, RELEASE, searchFor, test } from './fixtures';

test.describe('the releases', () => {
  test.beforeEach(async ({ page }) => {
    await blockExternalOrigins(page);
    await enterApp(page);
    await page.goto('/');
    await page.locator(RELEASE).first().waitFor();
  });

  test('narrows the catalogue with the search box and says how many are showing', async ({ page }) => {
    const all = await page.locator(RELEASE).count();
    await searchFor(page, 'claude');

    await expect(page.locator(RELEASE).first()).toContainText('Claude');
    const found = await page.locator(RELEASE).count();
    expect(found).toBeLessThan(all);
    await expect(page.locator('#all-title + .count')).toContainText(`${found} of ${all} releases.`);
  });

  test('clears the search with Escape', async ({ page }) => {
    const all = await page.locator(RELEASE).count();
    await searchFor(page, 'claude');
    await expect(page.locator(RELEASE)).not.toHaveCount(all);

    await page.keyboard.press('Escape');
    await expect(page.locator(RELEASE)).toHaveCount(all);
  });

  test('narrows by category to as many releases as the choice promised', async ({ page }) => {
    const all = await page.locator(RELEASE).count();
    const show = page.getByRole('combobox', { name: 'Show' });
    const promised = Number(
      /\((\d+)\)/.exec((await show.locator('option[value="open-weight"]').textContent()) ?? '')?.[1]
    );
    expect(promised).toBeGreaterThan(0);

    await show.selectOption('open-weight');

    await expect(page.locator(RELEASE)).toHaveCount(promised);
    await expect(page.locator('#all-title + .count')).toContainText(`${promised} of ${all} releases.`);
  });

  test('narrows by lab, and back again', async ({ page }) => {
    const all = await page.locator(RELEASE).count();
    const labs = page.getByRole('group', { name: 'Filter by lab' });
    const openai = labs.getByRole('button', { name: /^OpenAI/ });

    await openai.click();
    await expect(openai).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(RELEASE)).not.toHaveCount(all);
    const makers = await page.locator(`${RELEASE} .by`).allTextContents();
    expect(new Set(makers)).toEqual(new Set(['OpenAI']));

    await openai.click();
    await expect(labs.getByRole('button', { name: 'All labs' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator(RELEASE)).toHaveCount(all);
  });

  test('clears the filters again', async ({ page }) => {
    const all = await page.locator(RELEASE).count();
    const show = page.getByRole('combobox', { name: 'Show' });
    await show.selectOption('multimodal');
    await searchFor(page, 'no release is called this');
    await expect(page.locator(RELEASE)).toHaveCount(0);

    await page.getByRole('button', { name: 'Show all releases' }).click();
    await expect(show).toHaveValue('all');
    await expect(page.locator(RELEASE)).toHaveCount(all);
  });

  test('orders by price either way and keeps the unpriced last', async ({ page }) => {
    await goToList(page);
    const sort = page.getByRole('group', { name: 'Sort releases by' });

    // A release's place among the priced ones: what it charges for output.
    const prices = async () => {
      const cells = await page.locator(`${RELEASE} .c-price`).allTextContents();
      return cells.map((cell) => {
        if (cell.includes('No price')) return null;
        return cell.includes('Free') ? 0 : Number(cell.split('/')[1].replace(/[^\d.]/g, ''));
      });
    };

    for (const [spoken, sign] of [
      ['lowest first', 1],
      ['highest first', -1],
    ] as const) {
      await sort.getByRole('button', { name: /^Price/ }).click();
      await expect(sort.getByRole('button', { name: /^Price/ })).toHaveAttribute('aria-pressed', 'true');
      await expect(sort.getByLabel(spoken)).toBeVisible();

      const shown = await prices();
      const known = shown.filter((price) => price !== null);
      expect(known.length).toBeGreaterThan(1);
      expect(known.length).toBeLessThan(shown.length);
      // Nothing priced after the first release without a price.
      expect(shown.slice(0, known.length)).toEqual(known);
      expect(known).toEqual([...known].sort((a, b) => (a - b) * sign));
    }
  });

  // A lab whose mark we do not hold shows its initial, and nothing invented.
  test('shows a logo that loads, or the initial of a lab we hold none for', async ({ page }) => {
    const broken = await page.locator(RELEASE).evaluateAll(async (rows) => {
      const works = async (row: Element) => {
        if (row.querySelector('.logo .logo-initial')?.textContent?.trim()) return true;
        const image = row.querySelector<HTMLImageElement>('.logo img');
        if (image)
          return image.decode().then(
            () => image.naturalWidth > 0,
            () => false
          );
        const mono = row.querySelector('.logo .mark-mono');
        const url = mono && /url\("?([^")]+)"?\)/.exec(getComputedStyle(mono).maskImage)?.[1];
        return url ? fetch(url).then((r) => r.ok && r.headers.get('content-type')?.includes('svg')) : false;
      };
      const results = await Promise.all(rows.map(works));
      return rows.filter((_, i) => !results[i]).map((row) => row.querySelector('.row-open')?.textContent);
    });
    expect(broken).toEqual([]);
    // The initial is the exception.
    const initials = await page.locator(`${RELEASE} .logo-initial`).count();
    expect(initials).toBeLessThan((await page.locator(RELEASE).count()) / 10);
  });

  test('says where the catalogue came from, once', async ({ page }) => {
    // The state of the catalogue is stated above the list, rather than on
    // every row of it.
    const state = page.locator('.catalogue-state');
    await expect(state).toHaveCount(1);
    await expect(state).toContainText(/Live reading|Cached reading|Curated catalogue/);
  });
});
