import AxeBuilder from '@axe-core/playwright';
import { blockExternalOrigins, enterApp, expect, ROUTES, test } from './fixtures';

/**
 * Accessibility gate.
 *
 * Every route is scanned in both themes against WCAG 2.1 A and AA. The gate
 * has no baseline: any violation, of any rule, fails the build. The findings
 * that used to be baselined — the muted text token, the nested interactive
 * cards and the decorative avatar initials — have been fixed at source.
 */
test.describe('accessibility', () => {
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
        await page.addInitScript((t) => {
          window.localStorage.setItem('frontier_radar_theme', t);
        }, theme);

        await page.goto('/');

        if (route.nav !== 'Models') {
          await page.getByRole('navigation').getByRole('button', { name: route.nav, exact: true }).click();
          await expect(page.getByRole('heading', { name: route.heading }).first()).toBeVisible();
        } else {
          await page.locator('.model-intel-card').first().waitFor();
        }

        // Wait for the route to finish rendering its content before scanning,
        // so the violation count does not depend on fetch timing.
        await page.locator(route.ready).first().waitFor();

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        const summary = results.violations.map((violation) => ({
          id: violation.id,
          impact: violation.impact,
          nodes: violation.nodes.length,
          help: violation.help,
          targets: violation.nodes.slice(0, 4).map((node) => node.target.join(' ')),
        }));

        if (summary.length > 0) {
          console.log(`[a11y:${route.name}:${theme}]\n${JSON.stringify(summary, null, 2)}`);
        }

        expect(summary).toEqual([]);
      });
    }
  }
});
