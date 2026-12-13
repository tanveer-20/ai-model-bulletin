# Bug Record: Live sample stories dated as recent; two clock formats

- **Date**: 2026-12-13
- **Severity**: Medium (sample recency), Low (clock format)
- **Status**: Resolved
- **Impacted Area**: Services (`liveFeeds`), Feed domain (`liveWire`)

---

## 1. Bug Verification

### Problem Statement

1. When the release wire could not be reached, Live showed illustrative stories labelled "SAMPLE" in the tab but each story still said "1 hour ago", "1 day ago", "6 days ago".
2. Live said "Read at 19:42" (24-hour) while the Radar and Settings said "07:42 PM".

### Reproduction & Evidence

Production `#/live` with the wire unreachable:

```
Sample entries — the release wire could not be reached, so these are illustrative rather than current. Read at 19:42.
Model Drop · ai.meta.com • 1 hour ago · Meta drops Muse Wonder …
```

- **Expected Behavior**: Sample entries make no claim about their age; the app tells time one way.
- **Actual Behavior**: Hard-coded relative ages on bundled entries; `formatClock` built `HH:MM` by hand.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

- `FALLBACK_NEWS` in `src/services/liveFeeds.ts` carries literal `timeAgo` strings and was returned as-is by `sample()`.
- `formatClock` in `src/domain/feed/liveWire.ts` padded hours/minutes manually; the catalogue uses `toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })` (`App.tsx`, `dailySync.ts`).

### Code Trace

- `src/services/liveFeeds.ts` `fetchLiveAINews` fallback returns.
- `src/domain/feed/liveWire.ts` `formatClock`.

### Why Safeguards Missed It

`liveWire.test.ts` only asserted the label contains "Read at"; nothing covered the sample stories' ages.

---

## 3. The Fix & Verification

### Solution Architecture

- `asSampleStories()` replaces each fallback story's `timeAgo` with "Sample entry" on both fallback paths.
- `formatClock` uses the same `toLocaleTimeString` options as the catalogue.

### Modified Files & Key Changes

- `src/services/liveFeeds.ts`: `asSampleStories`, used for both fallback returns.
- `src/domain/feed/liveWire.ts`: `formatClock` via `toLocaleTimeString`.
- `src/services/__tests__/liveFeeds.test.ts` (new): no "ago" on sample stories; clock matches the catalogue format.

### Self-Healing & Migration

None; no persisted state.

### Verification Results

- [x] New tests failed before and pass after (`npx vitest run`: 300 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server (wire unreachable): 11 × "Sample entry", 0 × "… ago"; note reads "Read at 07:54 PM."
