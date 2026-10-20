import AxeBuilder from '@axe-core/playwright';
import { blockExternalOrigins, enterApp, expect, test } from './fixtures';

/**
 * Accessibility gate.
 *
 * Known, already-tracked violations are baselined with a node cap so the gate
 * blocks *new* accessibility debt while the tracked items are fixed. Every
 * entry here is tracked in docs/features/2026-10-21-test-harness-and-ci-gate.md.
 */
const BASELINE: Record<string, { maxNodes: number; reason: string }> = {
  'nested-interactive': {
    // Model cards (36 on the radar, 5 saved tiles in settings) are
    // `div[role=button]` wrappers that contain real buttons, which WCAG 2.1.1
    // forbids. Fixing it means restructuring the card into a non-interactive
    // container with a primary action button — scheduled for Step 3
    // (design system extraction).
    maxNodes: 50,
    reason: 'Clickable card wrappers contain nested buttons; fixed in Step 3.',
  },
  'color-contrast': {
    // `--text-muted` is 3.4:1 on dark and 2.5:1 on light. Step 3 raises the
    // token to AA and this baseline entry is removed in the same commit.
    maxNodes: 300,
    reason: 'Muted text token is below AA; fixed in Step 3.',
  },
};

const ROUTES = [
  { name: 'models', nav: 'Models', heading: 'Frontier Radar' },
  { name: 'feed', nav: 'Feed', heading: 'Feed' },
  { name: 'compare', nav: 'Compare', heading: 'Model Showdown' },
  { name: 'live', nav: 'Live', heading: 'Live Wire' },
  { name: 'settings', nav: 'Settings', heading: 'Settings' },
];

test.describe('accessibility', () => {
  for (const route of ROUTES) {
    test(`${route.name} introduces no new accessibility violations`, async ({ page }) => {
      await blockExternalOrigins(page);
      await enterApp(page);
      await page.goto('/');

      if (route.nav !== 'Models') {
        await page.getByRole('navigation').getByRole('button', { name: route.nav, exact: true }).click();
        await expect(page.getByRole('heading', { name: route.heading }).first()).toBeVisible();
      } else {
        await page.locator('.model-intel-card').first().waitFor();
      }
      await page.waitForTimeout(300);

      const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();

      const failures: string[] = [];

      for (const violation of results.violations) {
        const baseline = BASELINE[violation.id];

        if (!baseline) {
          failures.push(
            `NEW ${violation.id} (${violation.impact}) x${violation.nodes.length} — ${violation.help}`
          );
          continue;
        }

        if (violation.nodes.length > baseline.maxNodes) {
          failures.push(
            `REGRESSED ${violation.id} (${violation.impact}) x${violation.nodes.length} > baseline ${baseline.maxNodes} — ${baseline.reason}`
          );
        }
      }

      if (failures.length > 0) {
        console.log(`[a11y:${route.name}]\n${failures.join('\n')}`);
      }

      expect(failures).toEqual([]);
    });
  }
});
