# `undefined%` Where a Reading Was Written Without a Number

**Date:** 2026-10-22
**Commit:** (this one)
**Kind:** bugfix
**User trigger:** screenshot of the deployed table showing `undefined%` in the SWE-bench column for several cached releases (DeepSeek-V3, DeepSeek-R1, Llama 3.3 70B, Apodex 1.1 Mini, Pareto 26.10 Preview, Qwen 2.5 Coder), while other rows showed the honest dash.

---

## 1. Bug Verification (expected vs. actual)

**Expected:** a benchmark cell shows a figure with provenance, or the dash — which says "this was never published". There is no third reading.

**Actual:** a third reading existed on the user's deployed state. `MeasurementValue` checked only whether a measurement *object* was present:

```tsx
{measurement ? (format ? format(measurement.value) : measurement.value) : fallback}
```

A stored object without a number (`{ source: '…' }`, `{ value: undefined }`) is truthy → `format(undefined)` → `` `${undefined}%` ``. The detail page had the same hole: `bench.value != null` passes a value-less object, then `width: ${undefined}%` and the text `{undefined}%` in the benchmark bars.

**Where the broken objects come from:** layers below the catalogue can hold readings in shapes the catalogue never writes — a bare number (older stores, user-added models: `sweBench: 88`), and a value-less object (partially written entries). Because precedence replaces an entry *wholesale*, one of those copies also **buried a verified reading**: the bundled curated DeepSeek R1 carries sourced `sweBench`/`math500`/`gpqaDiamond`/`mmluPro` figures, and the user's stale copy printed `undefined%` over them.

---

## 2. Root Cause — "Why It's Happening"

Two seams, both insufficient for data the app does not write itself:

1. **`src/components/MeasurementValue.tsx`** — the presence test used the *container* (`measurement ?`), not whether the reading could produce a number. Every benchmark cell in the table, cards, compare matrix and detail big-stats goes through this seam (the `ModelDetailPage` benchmark rows duplicated the check locally).
2. **`src/domain/catalog/compose.ts`** — `map.set(id, model)` replaced the buried entry's entire benchmark map. A stale unreadable copy therefore did not merely show wrongly; it *removed* the catalogue's own sourced figures from the reader's view.

The composed local state could never reproduce this (the current mapper writes `{}` → dash), which is why every baseline stayed green while the user's cache showed `undefined%`. This is the same class as the creator-label defect fixed earlier: a cache the user wrote under an older release of the app. Hence the same cure — self-healing on read, not a migration.

**Files and lines traced:** `MeasurementValue.tsx:23` (truthy-container test); `ModelDetailPage.tsx:292-305` (`bench.value.value`); `compose.ts apply()` (`map.set` wholesale); `dailySync.ts loadSavedSyncedModels` (price sanitise precedent, benchmarks absent).

---

## 3. The Fix

### The reading seam (`src/domain/measurements.ts`)

- `asReading(reading)` — a bare number becomes `{ value: n }`, shown without a note (the interface never pretends someone published it); a reading whose number never arrived becomes `undefined`.
- `settledReadings(benchmarks)` — maps a whole stored map to the one shape a reading can take, dropping what cannot produce a number. The stored types are honest about it: `StoredReadings` declares that the layers below may hold `Measurement | number | undefined`.

### The carry (no sourced reading may be buried)

`compose.ts` now settles every entry's benchmark map on the way in, and when a higher-precedence copy of the same release cannot read a key that the buried one can, the buried reading is **carried forward with its provenance**. Precedence still wins wherever the winning entry has a readable reading. Verified DeepSeek R1 resurfaces in the user's view even though a stale copy shadows its id.

### The paint (`MeasurementValue.tsx`, `ModelDetailPage.tsx`)

- `MeasurementValue` renders the dash unless `measurementValue()` produces a number, and the provenance note attaches only to a reading that has one — a dash does not carry a "Source: …" title for a figure it is not showing.
- The detail page's benchmark rows compute `value: measurementValue(...)`, guard and draw by the number (`width: ${bench.value}%`), falling back to `bench.reading` only for the label/note.

### Cache self-healing (`dailySync.ts`)

`loadSavedSyncedModels` (the same path that sanitises prices "in case a cache was written before the price maths was fixed") now settles benchmark maps too — the stale shapes are gone from the user's cache on the next read/sync, no migration, no reset.

**Changed files**

| File | Change |
|------|--------|
| `src/domain/measurements.ts` | `asReading`, `settledReadings`, `StoredReading(s)` types |
| `src/domain/catalog/compose.ts` | settle-on-entry + carry buried readable readings |
| `src/services/dailySync.ts` | cache read path settles benchmark maps |
| `src/components/MeasurementValue.tsx` | dash on unreadable readings; note only with a number |
| `src/components/ModelDetailPage.tsx` | benchmark rows draw from the readable value |
| `src/domain/__tests__/measurements.test.ts` | 7 new cases: NaN/undefined/held-value/bare-number through both accessors, settle semantics |
| `src/domain/catalog/__tests__/compose.test.ts` | 4 new cases: carry a sourced reading past an unreadable copy, settle a bare-number layer, precedence wins on readable-vs-readable, carry nothing when both unreadable |
| `tests/e2e/smoke.spec.ts` | regression: seeds the broken cache (`62.1` number, `{source}` object, `{value: undefined}` shadowing a sourced release) and asserts **no `undefined` text anywhere** while the legacy bare number still shows |

---

## 4. Verification

- `npm.cmd run test` — 222 unit tests pass (was 208; +14).
- `npm.cmd exec -- playwright test` — **88 passed** (86 + the new stale-cache regression on desktop and mobile), **zero baseline churn** — every healthy rendering is byte-identical to the reviewed baselines.
- Production-build probe (`test-results/audit/stale-cache-healed.png`), seeding the exact stale shapes the user's cache holds: `deepseek-r1` shows the carried sourced **49.2%**, the legacy bare number shows **62.1%**, the value-less object shows the **dash**. (First probe printed `undefined%` because the local preview still served the pre-fix build — a reminder that the visual check must happen against a freshly built bundle.)
- `npm.cmd run typecheck` clean; `npm.cmd run lint` shows only the two pre-existing warnings; `npm.cmd run build` + `bundle:budget` clean.

**Follow-up owned by ADR 0006 (who-writes-the-catalogue):** the carry logic is a merge-time kindness, not a substitute for the store holding correct shapes; once a scheduled job owns the catalogue writes, the shapes it writes make `asReading` a no-op barrier rather than load-bearing.
