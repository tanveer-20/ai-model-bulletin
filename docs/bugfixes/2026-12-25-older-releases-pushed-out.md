# Bug Fix: releases were pushed out of the catalogue by newer ones

- **Status**: Fixed
- **Date**: 2026-12-25
- **Affected Component/Service**: `src/domain/ingest/`, `scripts/localAutoSync.ts`, `src/data/liveSyncedCatalog.json`

## 1. Bug Verification

- **Expected**: a model released in the last few months is in the catalogue.
- **Actual**: Claude Opus 5.5 (22 Sep), Claude Fable 5.1 (1 Sep), Claude Sonnet 5.5
  and Claude Haiku 5.5 were missing. OpenRouter listed all of them on 2026-12-25.
- **Evidence**: the committed snapshot held 30 releases, the oldest from
  2026-11-17. The same payload holds 172 noteworthy releases from the past year.
- This checkout was also six commits behind `origin/main`, so its offline
  catalogue predated Claude Opus 5.6 and Claude Sonnet 5.6 (21 Dec).

## 2. Root Cause Analysis

`ingestOpenRouter` and `buildSnapshot` both defaulted to `limit = 30` and sorted
newest first. The catalogue was therefore the newest 30 releases by count, not by
date, and a busy month of launches evicted everything before it.

`npm run sync` had a second fault: without Supabase credentials it rewrote the
snapshot with no benchmark values, erasing the published ones.

## 3. The Fix

- The catalogue covers a span of time: `catalogueWindowDays: 365` in
  `src/domain/ingest/openrouter.ts`, applied in `ingestOpenRouter`. The count
  limit stays available to callers and is off by default.
- `scripts/localAutoSync.ts` carries existing readings across with
  `carryReadings` when it cannot read them.
- The snapshot was regenerated.
- **Self-healing**: a browser's cached catalogue is refreshed by the next sync, which
  now admits the missing releases. No cache key changes.
- **Verification**: a unit test admits a 94-day-old release behind 60 newer ones and
  leaves out one from 500 days ago.
