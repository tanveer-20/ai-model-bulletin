import fs from 'node:fs';
import path from 'node:path';
import { blockExternalOrigins, enterApp, expect, test } from './fixtures';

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

  // --- models / radar ---
  // The radar is a table on a wide screen; this fingerprint reads the card's
  // structure, so it asks for the card view.
  await page.getByRole('button', { name: 'Card view' }).click();
  await page.locator('.model-intel-card').first().waitFor();
  await page.waitForTimeout(600);

  fingerprint.header = await page.evaluate(() => {
    const text = (sel: string) => document.querySelector(sel)?.textContent?.trim() ?? null;
    return {
      title: document.title,
      h1: [...document.querySelectorAll('h1')].map((h) => h.textContent?.trim()),
      tracking: text('.feed-header p'),
      theme: document.documentElement.getAttribute('data-theme'),
    };
  });

  fingerprint.kpis = await page.evaluate(() =>
    [...document.querySelectorAll('.telemetry-card')].map((card) => ({
      label: card.querySelector('.telemetry-card-label')?.textContent?.trim(),
      value: card.querySelector('.telemetry-card-value')?.textContent?.trim(),
      sub: card.querySelector('.telemetry-card-sub')?.textContent?.trim(),
    }))
  );

  fingerprint.categoryPills = await page.evaluate(() =>
    [...document.querySelectorAll('.feed-filter-row .pill-btn')].map((b) => b.textContent?.trim())
  );

  fingerprint.creatorChips = await page.evaluate(() =>
    [...document.querySelectorAll('.provider-chip')].map((b) => b.textContent?.trim())
  );

  fingerprint.cards = await page.evaluate(() =>
    [...document.querySelectorAll('.model-intel-card')].slice(0, 12).map((card) => ({
      creator: card.querySelector('.model-card-creator-pill')?.textContent?.trim(),
      badges: [...card.querySelectorAll('.model-card-badges > *')].map((b) => b.textContent?.trim()),
      name: card.querySelector('.model-card-name')?.textContent?.trim(),
      headline: card.querySelector('.model-card-headline')?.textContent?.trim(),
      architecture: card.querySelector('.model-card-main > div:last-child')?.textContent?.trim(),
      cells: [...card.querySelectorAll('.telemetry-cell')].map((cell) => ({
        label: cell.querySelector('.telemetry-cell-label')?.textContent?.trim(),
        value: cell.querySelector('.telemetry-cell-value')?.textContent?.trim(),
      })),
      actions: [...card.querySelectorAll('.model-card-footer button, .model-card-footer .card-inspect-link')].map(
        (b) => b.textContent?.trim()
      ),
    }))
  );

  // --- model detail ---
  await page.locator('.model-intel-card').first().click();
  await page.locator('.detail-page').waitFor();
  await page.waitForTimeout(400);

  fingerprint.detail = await page.evaluate(() => {
    const text = (sel: string) => document.querySelector(sel)?.textContent?.trim() ?? null;
    return {
      heroTitle: text('.detail-hero-title'),
      heroSubtitle: text('.detail-hero-subtitle'),
      headline: text('.detail-hero-headline'),
      tabs: [...document.querySelectorAll('.detail-tab')].map((t) => t.textContent?.trim()),
      cards: [...document.querySelectorAll('.detail-card')].map((c) => ({
        title: c.querySelector('.detail-card-title')?.textContent?.trim(),
        body: c.textContent?.trim().slice(0, 400),
      })),
    };
  });

  await page.getByRole('button', { name: 'Specs & Cost' }).click();
  await page.waitForTimeout(300);
  fingerprint.detailSpecs = await page.evaluate(() =>
    [...document.querySelectorAll('.spec-item')].map((item) => ({
      label: item.querySelector('.spec-label')?.textContent?.trim(),
      value: item.querySelector('.spec-value')?.textContent?.trim(),
    }))
  );

  await page.getByRole('button', { name: 'Back' }).click();
  await page.waitForTimeout(300);

  // --- compare ---
  await page.getByRole('navigation').getByRole('button', { name: 'Compare', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Model Showdown' })).toBeVisible();
  await page.getByRole('button', { name: /2026 Frontier Titans/i }).first().click();
  await page.waitForTimeout(600);

  fingerprint.compare = await page.evaluate(() => ({
    presets: [...document.querySelectorAll('.pill-btn')].map((b) => b.textContent?.trim()),
    columns: [...document.querySelectorAll('.compare-col')].map((col) => ({
      name: col.querySelector('h3')?.textContent?.trim(),
      subtitle: col.querySelector('.compare-col p')?.textContent?.trim(),
      benchmarks: [...col.querySelectorAll('.compare-col > div:nth-child(3) > div')].map((row) => ({
        label: row.querySelector('span')?.textContent?.trim(),
        value: row.querySelector('.mono')?.textContent?.trim(),
        leader: !!row.querySelector('.leader-badge'),
      })),
      specs: [...col.querySelectorAll('.specs-table tr')].map((tr) =>
        [...tr.querySelectorAll('td')].map((td) => td.textContent?.trim())
      ),
    })),
  }));

  // --- feed ---
  await page.getByRole('navigation').getByRole('button', { name: 'Feed', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Feed' })).toBeVisible();
  await page.locator('article').first().waitFor();
  await page.waitForTimeout(400);

  fingerprint.feed = await page.evaluate(() => ({
    header: document.querySelector('.feed-header p')?.textContent?.trim(),
    filters: [...document.querySelectorAll('.pill-btn')].map((b) => b.textContent?.trim()),
    articles: [...document.querySelectorAll('article')].slice(0, 5).map((a) => ({
      author: a.querySelector('div > div > div')?.textContent?.trim(),
      title: a.querySelector('h2')?.textContent?.trim(),
      summary: a.querySelector('p')?.textContent?.trim(),
      tags: [...a.querySelectorAll('span')].map((s) => s.textContent?.trim()).slice(0, 8),
    })),
  }));

  // --- live wire ---
  await page.getByRole('navigation').getByRole('button', { name: 'Live', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Live Wire' })).toBeVisible();
  await page.locator('.news-item-card').first().waitFor();
  await page.waitForTimeout(500);

  fingerprint.live = await page.evaluate(() => ({
    tabs: [...document.querySelectorAll('.pill-btn')].map((b) => b.textContent?.trim()),
    stories: [...document.querySelectorAll('.news-item-card')].map((s) => ({
      tag: s.querySelector('.news-tag')?.textContent?.trim(),
      meta: s.querySelector('.news-content span:nth-child(2)')?.textContent?.trim(),
      title: s.querySelector('.news-title')?.textContent?.trim(),
    })),
  }));

  // --- settings ---
  await page.getByRole('navigation').getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Settings' })).toBeVisible();
  await page.waitForTimeout(300);

  fingerprint.settings = await page.evaluate(() => ({
    sections: [...document.querySelectorAll('.feed-header + div > h3, h3')].map((h) => h.textContent?.trim()),
    rows: [...document.querySelectorAll('.settings-row')].map((r) => r.textContent?.trim().slice(0, 160)),
    account: document.querySelector('.settings-row')?.textContent?.trim().slice(0, 120),
  }));

  // --- persisted state ---
  fingerprint.storage = await page.evaluate(() =>
    Object.fromEntries(
      Object.keys(window.localStorage)
        .filter((k) => k !== 'aimb_entered')
        .map((k) => [k, (window.localStorage.getItem(k) ?? '').length])
    )
  );

  const out = path.join(process.cwd(), 'test-results', 'fingerprint.json');
  fs.mkdirSync(path.dirname(out), { recursive: true });
  fs.writeFileSync(out, JSON.stringify(fingerprint, null, 2));
  console.log(`fingerprint written to ${out}`);
});
