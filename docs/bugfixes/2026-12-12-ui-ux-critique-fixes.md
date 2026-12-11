# Bug Record: UI/UX Critique Priority Fixes (Keyboard A11y, Mobile Layout & CSS Wiring)

- **Date**: 2026-12-12
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: `src/App.tsx`, `src/App.css`, `src/components/*`, `src/styles/utilities.css`

---

## 1. Bug Verification

### Problem Statement
An Impeccable dual-agent UI/UX critique (`impeccable critique` snapshot `.impeccable/critique/2026-12-11T19-27-34Z__src.md`, score `18/40`) identified five priority UX, accessibility, CSS, and data-truth defects across the post-login interface (excluding `LoginPage`, which was explicitly kept unchanged):

1. **P0 — Inaccessible Table Rows & Hidden Command Palette**: Default desktop Table rows (`ModelsPage.tsx`) bind `onClick` only to `<tr>` with no focusable `<button>`/`<a>`, while Grid cards nest `<button className="model-card-open">` inside a clickable `<div>`. `CommandPalette` (`Cmd/Ctrl+K`) has no visible button trigger.
2. **P1 — False `LEADER` Badge on Missing (`—`) Benchmarks in Mobile Compare**: `ComparePage.tsx` defaults missing benchmarks to `0` against `maxVal = -1`, declaring the first model `LEADER` when all models have `—` (confirmed visually in `compare-showdown-mobile-chrome-win32.png`).
3. **P1 — Missing CSS Classes, Duplicate `.select-control`, Icon Gaps, & Detached Nav Badge**:
   - `LiveWireFeed.tsx` uses undefined `.models-grid`, `.model-card`, `.action-btn-sm`.
   - `KnowledgeFeed.tsx` uses undefined `.badge` and `--border-light`.
   - `ModelDetailPage.tsx` uses undefined `.badge-frontier`.
   - `src/App.css` duplicates `.select-control` (`L842` vs `L931`), overrides `@media (max-width: 640px) .feed-header` with a later unlayered `.feed-header` rule, omits `inline-flex`/`gap` on `.btn-secondary` and `.detail-card-title`, and omits `position: relative` on `.app-nav-item` so `.app-nav-count` floats at the mobile dock corner above Settings.
4. **P1 — Mobile Dock Overlap, Broken Feed Scroll-to-Top FAB, Clipped Wire Tabs, & Grid Price Truncation**:
   - `KnowledgeFeed.tsx` `scrollToTop` scrolls `scrollContainerRef` (non-scrolling) instead of `window`, and the FAB overlaps the mobile bottom dock.
   - `LiveWireFeed.tsx` tab row clips `OpenRouter Hub` and hides `Hugging Face Trending` on mobile (`390px`), and Hugging Face `(0)` renders blank space.
   - `.model-telemetry-matrix` hardcodes `repeat(4, 1fr)`, wasting 50% of 2-cell synced cards and truncating prices (`$0.15/$0...`).
5. **P2 — Barren Synced Detail Overviews, Missing Null-Guard, Silent Note Save, & Rigid Back Routing**:
   - Synced models without editorial prose render an almost empty Overview tab in `ModelDetailPage.tsx`.
   - `beatsPredecessor.benchmarkDelta` lacks a null-guard on the Benchmarks tab.
   - `Save Note` gives no confirmation feedback, and `Back` always routes to `'models'` regardless of the page the user came from.

### Reproduction & Evidence
- Confirmed via `tests/e2e/visual.spec.ts-snapshots/*.png` (`models-table-desktop`, `models-grid-desktop`, `compare-showdown-mobile`, `live-wire-mobile`, `feed-mobile`, `settings-mobile`, `model-detail-desktop`) and direct source inspection.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Code Trace
- `src/components/ModelsPage.tsx`: Table `<tr>` click-only handler; nested clickable `<div className="model-intel-card">`; `<span>` chip remove button.
- `src/components/ComparePage.tsx`: `winners` `useMemo` treats missing benchmark readings as `0` instead of delegating to `pickWinner()` from `src/domain/compare/rows.ts`.
- `src/App.css`: Cascade-overridden `@media (max-width: 640px) .feed-header`, duplicate `.select-control`, missing `position: relative` on `.app-nav-item`, missing `inline-flex`/`gap` on `.btn-secondary` & `.detail-card-title`, hardcoded `repeat(4, 1fr)` on `.model-telemetry-matrix`, and insufficient mobile dock bottom clearance.
- `src/components/LiveWireFeed.tsx` & `LiveWireFeed.css`: Missing `.models-grid`/`.model-card`/`.action-btn-sm` styles and non-scrollable mobile tab strip.
- `src/components/KnowledgeFeed.tsx`: Wrong scroll target in `scrollToTop()`, admin-gated clipboard error banner, clickable `<span>` tags.
- `src/components/ModelDetailPage.tsx` & `src/App.tsx`: Empty Overview fallback, unguarded `beatsPredecessor`, silent `Save Note`, and hardcoded `Back` destination.

---

## 3. The Fix & Verification

### Solution Architecture
- Keep `LoginPage.tsx` untouched per user instruction.
- Split fixes cleanly across TSX components/domain reuse (`App.tsx`, `ModelsPage.tsx`, `RadarToolbar.tsx`, `ComparePage.tsx`, `ModelDetailPage.tsx`, `KnowledgeFeed.tsx`, `LiveWireFeed.tsx`) and stylesheets (`App.css`, `CompareMatrix.css`, `LiveWireFeed.css`, `KnowledgeFeed.css`, `RadarToolbar.css`, `utilities.css`).
- Reuse `pickWinner()` from `src/domain/compare/rows.ts` in `ComparePage.tsx` rather than duplicating winner-selection logic.

### Verification Results
- `npm.cmd run typecheck` (`tsc -b`): passed (exit code `0`)
- `npm.cmd run lint` (`oxlint`): passed with `0` errors (`1` pre-existing warning in `src/App.tsx:171`)
- `npm.cmd run test` (`vitest run`): `20` test files passed, `226` tests passed
- `npm.cmd run build` (`tsc -b && vite build`): passed
- `npm.cmd run bundle:budget`: passed (`150.8 kB` gzipped / `200 kB` budget)
- `npx.cmd playwright test tests/e2e/a11y.spec.ts tests/e2e/smoke.spec.ts tests/e2e/radar.spec.ts tests/e2e/routing.spec.ts tests/e2e/reading.spec.ts`: `70` passed (including `20/20` WCAG 2.1 A/AA `a11y` checks)
- Note: `tests/e2e/visual.spec.ts` baselines were not regenerated (`npm run e2e:update`) in this pass.
