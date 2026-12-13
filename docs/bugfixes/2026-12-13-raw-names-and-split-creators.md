# Bug Record: Raw upstream names and split creator labels outside the Radar table

- **Date**: 2026-12-13
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: Catalog composition (`compose`), Creator registry

---

## 1. Bug Verification

### Problem Statement

Three symptoms of one gap, seen on production:

1. "More from OpenAI" on a model page listed `OpenAI: GPT-6.1 Terra (batch)`, `OpenAI: GPT-6.2 Astra`, … — raw upstream names.
2. The Radar table showed `Qwen: Qwen4 35B A3B` under Alibaba Cloud with its vendor line kept.
3. The creator filter listed both "Meta" and "Meta AI"; locally an older cache also filed 22 releases (e.g. `NVIDIA: Nemotron 3 Super`, `Poolside: Laguna S 2.1`) under "Open Community" with their vendor line, and `SpaceXAI: Grok 4.7` under xAI kept its prefix.

### Reproduction & Evidence

```
// production, #/models/synced-openai-gpt-6-1-terra-pro, "More from OpenAI"
OpenAI: GPT-6.1 Terra Pro (batch) · OpenAI: GPT-6.1 Terra · OpenAI: GPT-6.1 Sol (batch) …
// production, #/models, distinct creators
[..., "Meta AI", ..., "Meta", ...]
```

- **Expected Behavior**: Every view prints the readable name and the registry's label for the lab.
- **Actual Behavior**: Only the Radar table and detail header called `displayName`; every other view (`ModelDetailPage` tiles, `ComparePage`, `CompareMatrix`, `SettingsPage`, the compare dock) printed `model.name`. Creator labels were never canonicalised for curated entries.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

- `displayName` was a render-time helper; each view had to remember to call it, and most did not.
- Curated data uses `creator: 'Meta'` (`src/data/modelsData.ts:235`); nothing mapped it to the registry's "Meta AI".
- `creators.ts` had no "Qwen" alias for Alibaba Cloud or "SpaceXAI" alias for xAI, so `displayName` could not prove the vendor line named the same lab.
- Caches written before stable ids carry "Open Community" with no `stableId`, so `healCreatorLabel` in `dailySync.ts` cannot re-derive them.

### Code Trace

- `src/domain/catalog/legacy.ts` `displayName` (called only from `ModelsPage.tsx`, `ModelDetailPage.tsx:114`).
- `src/domain/catalog/compose.ts` final map returned entries as stored.
- `src/domain/creators.ts` alibaba / xai `aliases`.

### Why Safeguards Missed It

`displayName` was unit-tested, and the legacy test even pinned the Qwen prefix as kept. No test covered what composed entries look like to the views.

---

## 3. The Fix & Verification

### Solution Architecture

`composeCatalog` now returns every entry through `readable()`: the creator label is the registry's (`Meta` → `Meta AI`; unknown labs keep their own label), an entry filed under the community bucket recovers its lab from upstream's "Vendor:" line (registry colour when known), and `name` is `displayName` of the result. One seam, so every view prints the same thing without remembering to.

### Modified Files & Key Changes

- `src/domain/catalog/compose.ts`: `readable()` applied to the composed catalogue; `COMMUNITY_LABELS`.
- `src/domain/creators.ts`: `Qwen` alias for Alibaba Cloud; `SpaceXAI`/`SpaceX AI` for xAI.
- `src/domain/catalog/__tests__/compose.test.ts`: readable names/labels; vendor-line recovery from Open Community.
- `src/domain/catalog/__tests__/legacy.test.ts`: Qwen expectation updated to the intended behaviour.

### Self-Healing & Migration

Applied at read time on every composition, so existing caches and Supabase rows display correctly without being rewritten. Bookmarks, notes and comparisons are keyed by `id`, which is unchanged.

### Verification Results

- [x] Tests pass (`npx vitest run`: 298 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server: "More from OpenAI" shows `GPT-5.6 Sol`, `GPT-6.2 Astra`, … with no vendor lines or tiers; Radar has 0 prefixed names, 0 duplicates, one "Meta AI", Qwen rows read `Qwen4 35B A3B`; only "Free Models Router" remains under Open Community
