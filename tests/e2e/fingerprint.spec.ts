import fs from 'node:fs';
import path from 'node:path';
import { blockExternalOrigins, enterApp, expect, openRelease, RELEASE, test } from './fixtures';

/**
 * Behavioural fingerprint.
 *
 * Dumps a structured snapshot of what the app actually renders, so two builds
 * can be compared field by field. It asserts nothing: it is a diagnostic used
 * to prove that a refactor changed no behaviour.
 */
test('fingerprint', async ({ page }) => {
  test.skip(!!process.env.CI, 'Diagnostic tool; run locally with npm run fingerprint.');

  await blockExternalOrigins(page);
  await enterApp(page);
  await page.goto('/');

  const fingerprint: Record<string, unknown> = {};

  // --- releases ---
  await page.locator(RELEASE).first().waitFor();
  await page.waitForTimeout(600);

  fingerprint.releases = await page.evaluate(() => {
    const text = (el: Element | null) => el?.textContent?.trim() ?? null;
    const all = (sel: string) => [...document.querySelectorAll(sel)].map(text);
    return {
      title: document.title,
      theme: document.documentElement.getAttribute('data-theme'),
      headings: all('h1, h2'),
      hero: text(document.querySelector('.hero p')),
      count: text(document.querySelector('#all-title + .count')),
      shelf: all('.shelf .card'),
      show: all('.filters option'),
      labs: all('.filters .pill'),
      sorts: all('.sort button'),
      rows: [...document.querySelectorAll('.row')].map((row) => ({
        name: text(row.querySelector('.row-open')),
        lab: text(row.querySelector('.by')),
        cells: [...row.querySelectorAll('.cell')].map(text),
      })),
    };
  });

  // --- a release's sheet ---
  await openRelease(page);
  await page.waitForTimeout(400);

  fingerprint.sheet = await page.evaluate(() => {
    const all = (sel: string) =>
      [...document.querySelectorAll(`.detail-page ${sel}`)].map((el) => el.textContent?.trim());
    return {
      headings: all('h2, h3'),
      facts: all('.facts > div'),
      scores: all('.bench li'),
      specs: all('.specs > div'),
    };
  });

  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.waitForTimeout(300);

  // --- compare ---
  await page.getByRole('navigation').getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Model Showdown' })).toBeVisible();
  await page
    .getByRole('button', { name: /Frontier Titans/i })
    .first()
    .click();
  await page.waitForTimeout(600);

  fingerprint.compare = await page.evaluate(() => ({
    columns: [...document.querySelectorAll('.compare-col')].map((col) => col.textContent?.trim()),
    rows: [...document.querySelectorAll('main tr')].map((row) =>
      [...row.children].map((cell) => cell.textContent?.trim())
    ),
  }));

  // --- feed ---
  await page.getByRole('navigation').getByRole('button', { name: 'Feed', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Feed' })).toBeVisible();
  await page.locator('article').first().waitFor();
  await page.waitForTimeout(400);

  fingerprint.feed = await page.evaluate(() => ({
    header: document.querySelector('.feed-header p')?.textContent?.trim(),
    articles: [...document.querySelectorAll('article')].slice(0, 5).map((a) => ({
      title: a.querySelector('h2')?.textContent?.trim(),
      text: a.textContent?.trim().slice(0, 400),
    })),
  }));

  // --- live wire ---
  await page.getByRole('navigation').getByRole('button', { name: 'Live', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Live Wire' })).toBeVisible();
  await page.locator('.wire-source-note').waitFor();
  await page.waitForTimeout(500);

  fingerprint.live = await page.evaluate(() => ({
    sources: [...document.querySelectorAll('.wire-status')].map((b) => b.textContent?.trim()),
    note: document.querySelector('.wire-source-note')?.textContent?.trim(),
    stories: [...document.querySelectorAll('.news-item-card')].map((s) => s.textContent?.trim()),
  }));

  // --- settings ---
  await page.getByRole('navigation').getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.waitForTimeout(300);

  fingerprint.settings = await page.evaluate(() => ({
    sections: [...document.querySelectorAll('.settings-section')].map((s) => s.textContent?.trim().slice(0, 400)),
  }));

  // --- persisted state ---
  fingerprint.storage = await page.evaluate(() =>
    Object.fromEntries(Object.keys(window.localStorage).map((k) => [k, (window.localStorage.getItem(k) ?? '').length]))
  );

  const out = path.join(process.cwd(), 'test-results', 'fingerprint.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(fingerprint, null, 2));
  console.log(`fingerprint written to ${out}`);
});
