# Bug Record: Icon-only Controls Without Accessible Names

- **Date**: 2026-10-21
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: `src/components/BottomNav.tsx`, `src/components/SettingsPage.tsx`, `src/components/KnowledgeFeed.tsx`, `src/components/ModelsPage.tsx`

---

## 1. Bug Verification

### Problem Statement
Several interactive controls in the app had no accessible name. A screen reader announces them only as "button", and the axe accessibility scan reported them as **critical** WCAG 2.1 A violations (`button-name`, `select-name`, `label`), plus one `label-content-name-mismatch` where an `aria-label` contradicted the visible text.

### Reproduction & Evidence
Automated axe scan of the running application (`npm run e2e`, `tests/e2e/a11y.spec.ts`) reported, before the fix:

| Rule | Impact | Nodes | Offending elements |
|---|---|---|---|
| `button-name` | critical | 5 | `article > div > button:nth-child(4)` — the share control in every knowledge-feed article |
| `button-name` | critical | 1 | `.settings-row > .action-icon-btn` — the theme toggle in Settings |
| `label` | critical | 1 | `input` — the auto-sync checkbox, visually hidden behind the custom switch |
| `select-name` | critical | 1 | `select` — the sync-cadence dropdown in Settings |
| `label-content-name-mismatch` | serious | 1 | `button[aria-label="Compare"]` — the bottom-nav compare tab, whose visible text also contains the staged-count badge |

A keyboard-only walkthrough of the same controls confirmed the audit: each was announced without a name, and the compare tab was announced as "Compare" while displaying "Compare 3".

- **Expected Behavior**: every interactive control exposes a concise, non-contradictory accessible name.
- **Actual Behavior**: five controls announced only their role, and one control's accessible name disagreed with its visible label.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
1. **Icon-only buttons with no accessible name.** The affected controls are lucide icons inside a button with no text node. The codebase relies on the `title` attribute for tooltips, but `title` is only a *fallback* accessible name and axe does not accept it for `button-name` when the element has no other name source. `SettingsPage.tsx`'s theme toggle did not even have a `title`.
2. **Form controls without a programmatic label.** The auto-sync checkbox and the sync-cadence `<select>` are visually styled by custom CSS (`.settings-toggle-switch`, `.select-control`) and were written without an associated `<label>` or `aria-label`. The visible text next to them is a `<span>` inside a `.settings-row-label`, which is not a label element and therefore not programmatically associated.
3. **`aria-label` overriding visible text.** `BottomNav.tsx` set `aria-label={tab.label}` on every nav button. For the compare tab the button also renders a count badge, so the visible text was "Compare 3" while the accessible name was "Compare". WCAG 2.5.3 (Label in Name) requires the visible label to be contained in the accessible name; here it was not, so the control's name and its visible text disagreed.

### Why previous safeguards did not catch it
The project had **no automated accessibility testing at all** before 2026-10-21, and the `oxlint` configuration only enables `react/rules-of-hooks` and `react/only-export-components`. Nothing in the build pipeline could see an accessibility violation.

---

## 3. The Fix & Verification

### Solution Architecture
1. **Named every icon-only control.** Added `aria-label` (plus a matching `title` for the tooltip) to the feed share button, the Settings theme toggle, the Settings auto-sync checkbox and the Settings sync-cadence select. The labels describe the *action*, not the icon: "Share article", "Switch to light mode" / "Switch to dark mode", "Background auto-sync", "Sync cadence".
2. **Removed the contradictory `aria-label`.** `BottomNav.tsx` no longer sets `aria-label` on the nav buttons; the accessible name is computed from the visible label. The staged-count badge is now `aria-hidden="true"` so it does not leak into the name, keeping the announcement "Compare" while the count is still visible.
3. **Made the gate permanent.** The axe scan added in `docs/features/2026-10-21-test-harness-and-ci-gate.md` now runs on every route in both themes, and any *new* violation rule — or any baselined rule growing past its cap — fails the build.

### Modified Files
- `src/components/KnowledgeFeed.tsx`: accessible name for the share button.
- `src/components/SettingsPage.tsx`: accessible names for the theme toggle, the auto-sync checkbox and the sync-cadence select.
- `src/components/BottomNav.tsx`: removed the `aria-label`; badge marked `aria-hidden`.

### Verification Results
- [x] axe scan before the fix: 5 critical + 1 serious violation on the affected routes.
- [x] axe scan after the fix: **0 critical violations**; the only remaining rules are the two baselined ones (`nested-interactive`, `color-contrast`), each documented with a per-route cap in the feature record.
- [x] `npm run e2e`: 44 passed (smoke + accessibility, desktop and mobile, dark and light).
- [x] `npm run typecheck`, `npm run lint` and `npm run build` pass.
- [x] Keyboard walkthrough: every affected control now announces an action, and the compare tab announces "Compare" without contradicting its visible label.

### Residual work
- `nested-interactive` (41 nodes) and `color-contrast` (up to 415 nodes in light mode) remain and are tracked for Step 3 (design system extraction).
