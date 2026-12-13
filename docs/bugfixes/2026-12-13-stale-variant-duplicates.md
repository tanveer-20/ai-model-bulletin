# Bug Record: Stale routing variants and synced copies list a release twice

- **Date**: 2026-12-13
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Services (`dailySync`), Catalog composition (`compose`)

---

## 1. Bug Verification

### Problem Statement

On production (`6364c63`, the commit that was meant to deduplicate OpenRouter variants) the Radar still listed 13 releases twice under the same name, each at a different price — e.g. "GPT-6.1 Terra Pro" at $1/$5 and again at $0.50/$2.50. A browser with an older cache also showed curated releases twice (e.g. "Gemini 3.7 Flash", "Claude Fable 5").

### Reproduction & Evidence

On https://ai-model-bulletin.vercel.app/#/models, counting rows by `name|creator`:

```
GPT-6.1 Terra Pro|OpenAI x2, GPT-6.1 Terra|OpenAI x2, Claude Opus 5.5|Anthropic x2,
Claude Sonnet 5.5|Anthropic x2, Claude Haiku 5.5|Anthropic x2, Gemini 4 Argon|Google x2, … (13 pairs)
```

`localStorage.frontier_radar_synced_models_v3` still held, after a successful live sync, 11 entries such as
`synced-openai-gpt-6-1-terra-pro-batch :: OpenAI: GPT-6.1 Terra Pro (batch)`.

Locally, an old cache also produced `Gemini 3.7 Flash|Google x2`, `Claude Fable 5|Anthropic x2`, `Kimi K2.7 Code x2`, `Gemini 3.5 Flash x2` (curated `gemini-3-7-flash` + synced `synced-google-gemini-3-7-flash`).

- **Expected Behavior**: One row per release.
- **Actual Behavior**: A routing tier (`:batch`, `:free`) or a synced copy of a curated release rendered as a second row.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

1. Ingest (`src/domain/ingest/openrouter.ts` `isNoteworthy`, `src/domain/ingest/index.ts`) now rejects non-primary routing tiers and folds `:free` siblings — but only for what it reads *now*.
2. `runDailySync` keeps every cached entry that no fresh reading replaces (`retained = cached.filter(...)`). A `:batch` tier is never read again, so it is never replaced, so it is retained forever. `displayName` strips "(batch)", so it renders under the same name as the primary endpoint.
3. `composeCatalog` merged sources by `id` only. A synced endpoint's id (`synced-google-gemini-3-7-flash`) never equals the curated id (`gemini-3-7-flash`), so a synced copy of a curated release was a second entry.

### Code Trace

- `src/services/dailySync.ts` — `loadSavedSyncedModels` returned the cache unpruned; `runDailySync` `retained`/`combined`; `resolveCatalogSync` returned remote rows unpruned.
- `src/domain/catalog/compose.ts` — `apply()` keyed only by `model.id`.

### Why Safeguards Missed It

The dedup tests fed ingest fresh OpenRouter payloads. No test started from a cache written before the rule existed, and no test composed a synced entry against a curated one with a different id.

---

## 3. The Fix & Verification

### Solution Architecture

- `pruneSupersededVariants(models)` in `dailySync.ts` applies ingest's own rules (`isNonPrimaryRoutingVariant`, `canonicalModelId`) to an already-written list: non-primary tiers are dropped (by `stableId`, or by a "(batch)"-style name suffix for entries cached before stable ids), and a `:free` sibling yields to its canonical endpoint. It runs on cache read, on the merged list a sync writes, and on remote (Supabase) rows.
- `composeCatalog` folds a synced entry into a curated (bundled) entry with the same canonical creator and display name; the curated text stands and readings only the synced copy has are carried across, using the same carry rule as same-id merges.

### Modified Files & Key Changes

- `src/services/dailySync.ts`: `pruneSupersededVariants`; applied in `loadSavedSyncedModels`, `runDailySync`, `resolveCatalogSync`.
- `src/domain/catalog/compose.ts`: `releaseKey`; synced-into-curated folding; `carryReadings` extracted.
- `src/services/__tests__/dailySync.test.ts`: stale `:batch` (with and without stable id) and `:free` sibling cases.
- `src/domain/catalog/__tests__/compose.test.ts`: synced copy of a curated release folds in and carries its reading.

### Self-Healing & Migration

No migration. The cache is pruned every time it is read, and the pruned list is what the next successful sync writes back, so stale tiers leave `localStorage` on the first sync after deploy. Supabase rows are pruned on read as well.

### Verification Results

- [x] New tests failed before the fix and pass after (`npx vitest run`: 291 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server: seeded `:batch`/`:free` copies of GPT-6.3 Astra into the cache; the Radar shows one GPT-6.3 Astra row at $8/$40 and zero duplicate `name|creator` pairs (163 → 159 rows)
