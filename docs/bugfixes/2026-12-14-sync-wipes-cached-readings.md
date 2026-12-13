# Bug Record: A partially failed sync replaces published scores with dashes

- **Date**: 2026-12-14
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Services (`dailySync`), Catalog composition (`compose`)

---

## 1. Bug Verification

### Problem Statement

On production, from a network that blocks the Supabase host, the Radar showed "—" for GPQA on Qwen4 35B A3B, GLM 5.4, Amazon Ergo and Muse Ember 1.1, although those readings are published both in Supabase and in the bundled snapshot.

### Reproduction & Evidence

Supabase (`external_benchmarks`, last updated 2026-12-13 12:04 UTC) holds the readings:

```
qwen/qwen4-35b-a3b        gpqaDiamond 88    (epoch-ai, 2026-12-04)
z-ai/glm-5.4              gpqaDiamond 90.5  (epoch-ai, 2026-11-23)
amazon/ergo-1.0           gpqaDiamond 91.5  (epoch-ai, 2026-12-01)
meta/muse-ember-1.1:free  gpqaDiamond 92.3  (epoch-ai, 2026-12-08)
```

`src/data/liveSyncedCatalog.json` carries the same four (11 of its 30 entries have a reading). Yet the deployed Radar rendered "—" for each.

- **Expected Behavior**: A published reading survives a sync that could not re-read benchmarks.
- **Actual Behavior**: The sync reached OpenRouter, could not reach `external_benchmarks`, rebuilt each release with no readings, and replaced the cached entry wholesale.

(GPT-6.3 Astra, Nano Banana 3, MiniMax M4 and Step 5 have no row in either source; their dashes are correct.)

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

`runDailySync` fetches OpenRouter and `external_benchmarks` in parallel; a failed benchmark fetch is caught and yields no rows. `ingestOpenRouter` then produces entries without readings, `toLegacyModel` turns them into `live` entries, and `retained` drops every cached entry a refreshed one replaces. The cached readings (from the snapshot or an earlier, successful sync) were discarded with it. `composeCatalog` carries readings between *layers* with the same id, but the snapshot and the sync are the same (`synced`) layer, so nothing carried them.

### Code Trace

- `src/services/dailySync.ts` `runDailySync`: `refreshed` built from `result.newEntries`/`updatedEntries` alone; `retained` excludes replaced entries.

### Why Safeguards Missed It

Sync tests either had benchmark rows or started from an empty cache; none started from a cache with readings and a benchmark source that failed.

---

## 3. The Fix & Verification

### Solution Architecture

The carry rule `composeCatalog` already used is extracted as `carryReadings(model, buried)` (exported from `compose.ts`). `runDailySync` indexes the cache by `stableId` and `id`, and each refreshed entry carries forward any reading it cannot read itself, with its provenance. A fresh reading still wins key by key.

### Modified Files & Key Changes

- `src/domain/catalog/compose.ts`: `carryReadings` moved to module scope and exported; behaviour unchanged.
- `src/services/dailySync.ts`: refreshed entries carry cached readings.
- `src/services/__tests__/dailySync.test.ts`: cached reading kept when benchmarks are unreachable (in result and stored cache); fresh reading replaces the cached one.

### Self-Healing & Migration

Browsers whose cache was already wiped recover on the next sync that reaches `external_benchmarks`, or immediately if the cache is empty (the snapshot carries the readings and is no longer wiped). No migration needed.

### Verification Results

- [x] New test failed before the fix and passes after (`npx vitest run`: 309 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server (no Supabase), cache cleared, after the live sync: Qwen4 35B A3B 88%, GLM 5.4 90.5%, Amazon Ergo 91.5%, Muse Ember 1.1 92.3%; GPT-6.3 Astra and MiniMax M4 "—"; stored cache keeps all 11 readings
