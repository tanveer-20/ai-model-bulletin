import AxeBuilder from '@axe-core/playwright';
import { blockExternalOrigins, enterApp, expect, ROUTES, test } from './fixtures';

/**
 * Accessibility gate.
 *
 * Known, already-tracked violations are baselined with a per-route node cap so
 * the gate blocks *new* accessibility debt while the tracked items are fixed.
 * Any rule that is not listed here fails the build, as does any rule that grows
 * beyond its cap. Every entry is tracked in
 * docs/features/2026-10-21-test-harness-and-ci-gate.md.
 */
type RuleBaseline = { maxNodes: number; reason: string };

const MUTED_TEXT = 'Muted text token is below AA; fixed in Step 3.';
const NESTED_CARD = 'Model cards are div[role=button] wrappers containing real buttons; fixed in Step 3.';

/**
 * Per route *and* theme, because the light theme produces a different number
 * of contrast failures than the dark one (the muted token is 2.5:1 on white
 * against 3.4:1 on black). Caps sit roughly 10% above the observed counts so
 * ordinary content growth does not fail the build, while a genuine regression
 * does.
 */
const BASELINE: Record<string, Record<string, RuleBaseline>> = {
  'models:dark': {
    'color-contrast': { maxNodes: 275, reason: MUTED_TEXT },
    'nested-interactive': { maxNodes: 38, reason: NESTED_CARD },
  },
  'models:light': {
    'color-contrast': { maxNodes: 430, reason: MUTED_TEXT },
    'nested-interactive': { maxNodes: 38, reason: NESTED_CARD },
  },
  'feed:dark': { 'color-contrast': { maxNodes: 44, reason: MUTED_TEXT } },
  'feed:light': { 'color-contrast': { maxNodes: 49, reason: MUTED_TEXT } },
  'compare:dark': { 'color-contrast': { maxNodes: 10, reason: MUTED_TEXT } },
  'compare:light': { 'color-contrast': { maxNodes: 10, reason: MUTED_TEXT } },
  'live:dark': { 'color-contrast': { maxNodes: 30, reason: MUTED_TEXT } },
  'live:light': { 'color-contrast': { maxNodes: 42, reason: MUTED_TEXT } },
  'settings:dark': {
    'color-contrast': { maxNodes: 26, reason: MUTED_TEXT },
    'nested-interactive': { maxNodes: 7, reason: NESTED_CARD },
  },
  'settings:light': {
    'color-contrast': { maxNodes: 26, reason: MUTED_TEXT },
    'nested-interactive': { maxNodes: 7, reason: NESTED_CARD },
  },
};

const THEMES = ['dark', 'light'] as const;

test.describe('accessibility', () => {
  for (const route of ROUTES) {
    for (const theme of THEMES) {
      test(`${route.name} (${theme}) introduces no new accessibility violations`, async ({ page }) => {
        await blockExternalOrigins(page);
        await enterApp(page);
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

        await page.evaluate((t) => document.documentElement.setAttribute('data-theme', t), theme);
        await page.waitForTimeout(300);

        const results = await new AxeBuilder({ page })
          .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
          .analyze();

        const caps = BASELINE[`${route.name}:${theme}`] ?? {};
        const failures: string[] = [];

        for (const violation of results.violations) {
          const cap = caps[violation.id];

          if (!cap) {
            failures.push(
              `NEW ${violation.id} (${violation.impact}) x${violation.nodes.length} — ${violation.help}`
            );
            continue;
          }

          if (violation.nodes.length > cap.maxNodes) {
            failures.push(
              `REGRESSED ${violation.id} (${violation.impact}) x${violation.nodes.length} > cap ${cap.maxNodes} — ${cap.reason}`
            );
          }
        }

        const observed = results.violations
          .map((violation) => `${violation.id}=${violation.nodes.length}`)
          .join(', ');
        console.log(`[a11y:${route.name}:${theme}] ${observed || 'clean'}`);

        if (failures.length > 0) {
          console.log(`[a11y:${route.name}:${theme}]\n${failures.join('\n')}`);
        }

        expect(failures).toEqual([]);
      });
    }
  }
});
