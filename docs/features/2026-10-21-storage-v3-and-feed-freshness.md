# Feature Specification: Storage v3, Validated Imports & Feed Freshness

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Data Sync

---

## 1. Problem Statement

### User Need & Context
Two things in the app still behaved as though the data they held was trustworthy:

1. **Restoring a backup could break the app.** A malformed entry was accepted and then rendered by six screens that dereference `pricing` and `specs` directly.
2. **The Live Wire could not tell a live reading from a sample.** When Hacker News was unreachable, a hard-coded list of eleven stories was rendered in exactly the same way as real news — same styling, same vote counts, same "1 hour ago". Nothing on the screen said the feed was not live.

### User Stories & Acceptance Criteria
- [x] As a user, restoring a backup restores what is usable and reports what was skipped.
- [x] As a user, my existing data is carried forward when the app's storage format changes — never silently discarded.
- [x] As a user, the Live Wire tells me when I am looking at sample material rather than a live feed.
- [x] As a user, the catalogue never records a fallback as though it were a reading.
- [x] Edge cases handled: a truncated file, a file from an older version, a file with a malformed model, a source that is unreachable.

### Non-goals
- A full data-versioning framework; a single schema version with a migration ladder is enough.
- Caching the feeds between visits; the freshness label reflects the reading in this session.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Trust the backup, catch the crash at render time.** Rejected — the same file would break whichever screen the user happened to open first.
2. **Option B: Validate with a schema library.** Rejected — a dependency for one payload shape; a focused validator is smaller and states exactly what the interface needs.
3. **Option C (Selected): Validate at the boundary, sanitise on every read, migrate forward.** One validator, applied wherever data enters the app, plus a migration that carries v2 data into v3.

### Design & Architecture
- **Storage**: `frontier_radar_user_data_v3`. Reading v3 → migrating v2 → falling back to the seeded defaults. The v1 format and the synced-model caches are purged; v2 is migrated, never dropped.
- **Validation**: `isUsableModel()` states the minimum a model needs to render (id, name, numeric prices, numeric context). `sanitizeUserData()` applies it and repairs the collections around it.
- **Import result**: `{ data, rejectedModels, reason }` instead of "the data or null".
- **Freshness**: every feed read returns `{ data, freshness: 'live' | 'sample', fetchedAt, error? }`. The catalogue sync uses the *raw* fetch, so a fallback can never be written into the catalogue; the browsing surface uses the labelled result and shows a banner when it is a sample.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: Storage v3 with a v2 migration
- [x] Milestone 2: Model validation and sanitising at every entry point
- [x] Milestone 3: Import reporting
- [x] Milestone 4: Feed freshness (`live` / `sample`) through the live services
- [x] Milestone 5: The catalogue sync uses the raw fetch; the Live Wire shows a sample banner

### Modified / Created Files
- `src/services/storage.ts`: v3 key, migration, `isUsableModel()`, `sanitizeUserData()`, `ImportResult`.
- `src/components/ExportImportModal.tsx`: reports skipped entries and the reason a file was refused.
- `src/services/liveFeeds.ts`: `LiveResult<T>` with `freshness`, `fetchedAt` and `error`.
- `src/services/dailySync.ts`: uses the raw source read, so a fallback is never written into the catalogue.
- `src/components/LiveWireFeed.tsx`: per-source freshness and a "sample stories" banner.
- `src/services/__tests__/storage.test.ts`: 14 tests covering validation, import reporting and the migration.
- `src/services/__tests__/dailySync.test.ts`: updated to the raw fetch; covers the failure path.

### Verification & Testing
- [x] Unit tests — **94 passed**
- [x] End-to-end — **48 passed**, with the accessibility gate still clean on every route in both themes
- [x] Typecheck, lint and production build pass
- [x] Visual — the Live Wire snapshot was regenerated and the sample banner reviewed by hand

### Defects fixed
| Defect | Before | After |
|---|---|---|
| A malformed backup broke every screen | the file was accepted as-is | unusable entries are dropped and counted |
| A corrupt file said "invalid JSON backup file format" | one message for every failure | the reason is specific |
| The Live Wire could not be distinguished from a sample | identical rendering | an explicit banner names it |
| A fallback could be written into the catalogue | the offline sample was ingested as data | the raw fetch is used; a failure keeps the cache |
| A format change would have dropped user data | v2 was deleted with the other legacy keys | v2 is migrated into v3 |

### Follow-ups
- The catalogue topology decision (browser as a writer versus CI as the only writer) is still open; the divergence risk is now low because every writer shares one implementation.
- The curated catalogue and a live endpoint for the same release are still two records.
- `nested-interactive` (36 model cards + 5 saved tiles) and 3 decorative avatar initials remain the only accessibility findings; both are scheduled for the design-system step.
