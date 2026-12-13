# Bug Record: "Read at Just now" for an unread snapshot; ambiguous "N releases indexed" toast

- **Date**: 2026-12-13
- **Severity**: Low
- **Status**: Resolved
- **Impacted Area**: Services (`dailySync`), Components (`SettingsPage`), App shell toast

---

## 1. Bug Verification

### Problem Statement

During the production sweep the catalogue count moved from "85 models · Cached reading, read at 10:56 AM" to "115 models · Live reading", while a toast said "30 releases indexed". Investigation showed the jump itself is correct (the sync added 30 releases the cache did not have), but two pieces of wording misled:

1. On a first visit (no sync time stored) the header said "Cached reading, read at Just now" about the committed snapshot, which nobody had read.
2. "30 releases indexed" next to "115 models" reads like a total, not the count of *new* releases.

### Reproduction & Evidence

Local dev server, `frontier_radar_synced_models_v3` and `frontier_radar_last_sync_timestamp_v3` removed, reload `#/models`:

```
3ms:   48 models · Cached reading, read at Just now
586ms: 48 models · Live reading
```

- **Expected Behavior**: No read time is claimed for data that was never read; the toast says the releases are new.
- **Actual Behavior**: `getLastSyncTime()` defaulted to the string "Just now"; the toast omitted "new".

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

`getLastSyncTime()` returned `'Just now'` when no timestamp was stored, and `catalogueStatus()` interpolates any truthy value into "read at …". Settings repeated the same default.

### Code Trace

- `src/services/dailySync.ts` `getLastSyncTime`.
- `src/components/SettingsPage.tsx` "Last read {lastSyncTime || 'Just now'}".
- `src/App.tsx` `triggerDailySync` toast text.

### Why Safeguards Missed It

`status.test.ts` covers the label with and without a time, but nothing covered what `getLastSyncTime` returns on a first visit.

---

## 3. The Fix & Verification

### Solution Architecture

`getLastSyncTime()` returns `''` when nothing is stored, so the header reads "Cached reading" and Settings reads "Not read yet" until a sync happens. The toast reads "N new releases indexed".

### Modified Files & Key Changes

- `src/services/dailySync.ts`: `getLastSyncTime` returns `''` when unknown.
- `src/components/SettingsPage.tsx`: "Not read yet" when there is no read time.
- `src/App.tsx`: toast says "new".
- `src/services/__tests__/dailySync.test.ts`: `getLastSyncTime` on a first visit.

### Self-Healing & Migration

None; the stored timestamp key and format are unchanged.

### Verification Results

- [x] Tests pass (`npx vitest run`: 301 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server (cleared cache): header "48 models · Cached reading" → "Live reading"; Settings "Last read 07:56 PM · 48 releases tracked"
