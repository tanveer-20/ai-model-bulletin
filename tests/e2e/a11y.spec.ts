import AxeBuilder from '@axe-core/playwright';
import type { Page } from '@playwright/test';
import { blockExternalOrigins, enterApp, expect, openRelease, RELEASE, ROUTES, test, setTheme } from './fixtures';

/**
 * Accessibility gate.
 *
 * Every route is scanned in both themes against WCAG 2.1 A and AA. The gate
 * has no baseline: any violation, of any rule, fails the build. The findings
 * that used to be baselined — the muted text token, the nested interactive
 * cards and the decorative avatar initials — have been fixed at source.
 */
async function expectNoViolations(page: Page, name: string) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze();

  const summary = results.violations.map((violation) => ({
    id: violation.id,
    impact: violation.impact,
    nodes: violation.nodes.length,
    help: violation.help,
    targets: violation.nodes.slice(0, 4).map((node) => node.target.join(' ')),
  }));

  if (summary.length > 0) {
    console.log(`[a11y:${name}]\n${JSON.stringify(summary, null, 2)}`);
  }

  expect(summary).toEqual([]);
}

test.describe('accessibility', () => {
  for (const theme of ['dark', 'light'] as const) {
    test(`a release's sheet (${theme}) has no accessibility violations`, async ({ page }) => {
      await blockExternalOrigins(page);
      await enterApp(page);
      await setTheme(page, theme);
      await page.goto('/');
      await openRelease(page);
      await expectNoViolations(page, `sheet:${theme}`);
    });
  }

  for (const route of ROUTES) {
    for (const theme of ['dark', 'light'] as const) {
      test(`${route.name} (${theme}) has no accessibility violations`, async ({ page }) => {
        await blockExternalOrigins(page);
        await enterApp(page);

        // The theme is set before the application loads, so the page is
        // rendered in it from the start. Switching the theme afterwards is a
        // different question — it is a change the reader makes while the page
        // is open — and scanning the page half-way through that change tests
        // the change rather than the theme.
        await setTheme(page, theme);

        await page.goto('/');

        if (route.nav !== 'Models') {
          await page.getByRole('navigation').getByRole('button', { name: route.nav, exact: true }).click();
          await expect(page.getByRole('heading', { name: route.heading }).first()).toBeVisible();
        } else {
          await page.locator(RELEASE).first().waitFor();
        }

        // Wait for the route to finish rendering its content before scanning,
        // so the violation count does not depend on fetch timing.
        await page.locator(route.ready).first().waitFor();

        await expectNoViolations(page, `${route.name}:${theme}`);
      });
    }
  }
});
