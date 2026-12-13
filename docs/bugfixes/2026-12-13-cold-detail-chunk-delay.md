# Bug Record: First model page open waits ~5s on "Opening the details"

- **Date**: 2026-12-13
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: App shell (`App.tsx` lazy routes)

---

## 1. Bug Verification

### Problem Statement

On production, the first click on a model in the Radar showed a blank page with "Opening the details" for about five seconds before the detail page appeared.

### Reproduction & Evidence

- First open, cold cache, production: ~5s on the `PageLoading` fallback (screenshot during the 2026-12-13 sweep).
- Same navigation with the chunk cached, production: `{ ms: 436, ModelDetailPage-*.js transferSize: 0 }`.

So the wait is the download of the lazily-loaded `ModelDetailPage` chunk (and its icon chunks), not the page's own work.

- **Expected Behavior**: The detail page opens promptly on the first click.
- **Actual Behavior**: The chunk download only starts on click, so a slow or busy connection shows the fallback for seconds.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

`ModelDetailPage` and `ComparePage` are `React.lazy` routes. Lazy loading is right for the first paint, but nothing warmed the chunks afterwards, so the first navigation always paid a cold download behind `<Suspense fallback={<PageLoading label="Opening the details" />}>`.

### Code Trace

- `src/App.tsx` lazy declarations (L32–38) and `Suspense` fallback (~L351).

### Why Safeguards Missed It

Local development and repeat visits have the chunk cached; the delay only shows on a first visit over a real network.

---

## 3. The Fix & Verification

### Solution Architecture

`prefetchNextSteps()` in `App.tsx` imports the detail and compare chunks on `requestIdleCallback` (4s timeout; `setTimeout` fallback where unsupported), started once from an effect and cancelled on unmount. The loaders are shared with `lazy()`, so the click reuses the in-flight or finished import. The Feed is deliberately not prefetched (its curriculum pool is the largest asset).

### Modified Files & Key Changes

- `src/App.tsx`: `loadModelDetailPage` / `loadComparePage` loaders, `prefetchNextSteps`, effect.

### Self-Healing & Migration

None; no persisted state.

### Verification Results

- [x] Tests pass (`npx vitest run`: 298 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server: after a reload of `#/models` with no clicks, `ModelDetailPage.tsx` and `ComparePage.tsx` appear in resource timing within 5s
