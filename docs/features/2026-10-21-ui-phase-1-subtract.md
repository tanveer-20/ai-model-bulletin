# Feature Specification: The Interface Earns Its Colour — Phase 1, Subtract

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend
- **Plan**: `C:\Users\Admin\.opencode\plan\frontierradar-ui-polish.md`

---

## 1. Problem Statement

### User Need & Context

The radar read as generated rather than designed. The cause was not taste
but discipline: the screen filled **slots** rather than carrying information,
and made claims it could not keep.

- A green **LIVE TELEMETRY** badge sat in the header over a cached snapshot,
  with a "Cached" chip on every card underneath it.
- Four metric tiles occupied the top of the page, one of which reported the
  *absence* of a number ("Peak Arena Elo — / No published Arena score").
- "Live release tracked from OpenRouter." appeared on every tracked card in
  the list.
- The table repeated the creator twice on every row (in the name and in the
  CREATOR column), called its compare column "Showdown", and carried two
  round buttons per row.

The showdown, in the same application, with the same tokens, is calm and
legible: it aligns its values, repeats nothing, and earns its colour. The
radar was not doing that.

### User Stories & Acceptance Criteria
- [x] As a reader, the header says what state the catalogue is in — and it is true.
- [x] As a reader, the list starts higher: no strip of figures above it.
- [x] As a reader, I am not told the same thing on every card.
- [x] As a reader, a release's name is not repeated by its creator column.
- [x] As a reader, the word "dossier" is gone.
- [x] Edge cases handled: a catalogue with nothing live, nothing cached, or nothing curated.

### Non-goals
- Which view is the default (Phase 2).
- The colour system and the remaining copy (Phase 3).

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Keep the tiles and correct them.** Rejected — the owner chose to remove them, and a tile is a strong visual claim to spend on a metric the table already sorts by.
2. **Option B: Replace the beacon with another badge.** Rejected — a badge is a claim; a sentence in the header line is a description, and it can be wrong in only one place.
3. **Option C (Selected): State the catalogue's condition once, in words, and delete everything that repeated it.** The state is worked out by a pure domain function from the releases themselves, so the component cannot misreport it.

### Design & Architecture
- `src/domain/catalog/status.ts` *(new)*: `catalogueStatus(models, readAt)` and `showsFreshnessBadge(model, catalogue)`. The first says what the catalogue is; the second decides whether a row needs a badge of its own — only when it differs from the rest.
- `src/domain/catalog/legacy.ts`: `displayName(model)` strips the redundant "Creator: " prefix from a tracked release's name. The machine-ingested headline is now empty rather than "Live release tracked from OpenRouter.".
- `src/components/ModelsPage.tsx`: the beacon and the tile row are gone; the header line carries "48 models · Cached reading, read at 09:30 AM"; the per-card and per-row badges appear only where they differ; the table's first column is "Compare" and the chevron button is gone, because the row itself opens the release.

### Two data defects the phase uncovered

1. **The same release appeared twice.** The sync merged its refreshed reading with the cached list by the display-era id, so a release whose id had changed shape was kept twice — "NVIDIA: Nemotron 3.5 Super VL" and "NVIDIA: Nemotron 3.5 Super VL (free)" stood next to each other. The merge now compares the stable identity as well.
2. **The filler sentence was in the committed snapshot.** `src/data/liveSyncedCatalog.json` carried "Live release tracked from OpenRouter." in all thirty of its entries. The snapshot has been cleaned; the generator no longer produces it.

---

## 3. Implementation & Validation

### Modified / Created Files
- `src/domain/catalog/status.ts` *(new)* + `src/domain/catalog/__tests__/status.test.ts` *(new)*: 8 tests.
- `src/domain/catalog/legacy.ts`: `displayName`; the empty headline.
- `src/components/ModelsPage.tsx`: the header, the badges, the table's first column and actions.
- `src/components/ModelDetailPage.tsx`, `src/components/ComparePage.tsx`, `src/App.tsx`: "Dossier" → "Details".
- `src/services/dailySync.ts`: the merge compares stable identities.
- `src/data/liveSyncedCatalog.json`: the filler headline removed.
- `tests/e2e/smoke.spec.ts`: asserts the header line rather than the removed strip.

### Verification & Testing
- [x] Unit tests — 195 passed
- [x] End-to-end — 86 passed
- [x] Typecheck, lint and production build pass
- [x] The bundle budget check passes
- [x] The radar was read by hand, before and after

### Follow-ups
- Phase 2: the table becomes the default on desktop, the grid card is brought to the same standard, and the tests get a view-independent hook.
- The `telemetry-strip` CSS is now unused and goes in Phase 3.
