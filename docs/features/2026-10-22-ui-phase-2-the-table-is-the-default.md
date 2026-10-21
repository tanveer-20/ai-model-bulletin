# Feature Specification: The Interface Earns Its Colour — Phase 2, The Table Is the Default

- **Date**: 2026-10-22
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend
- **Plan**: `C:\Users\Admin\.opencode\plan\frontierradar-ui-polish.md`

---

## 1. Problem Statement

### User Need & Context

The radar's card grid was the only surface a reader saw, and it was the
surface that read as generated. The table — built in the same application,
with the same tokens — was already the better surface: it aligned its
values, it repeated nothing, and its colour was earned. It was simply not
the default.

The table had three problems of its own: four columns of dashes in a view of
tracked releases (none of which have published benchmark scores), the creator
printed twice on every row, and two round buttons per row.

### User Stories & Acceptance Criteria
- [x] As a reader on a wide screen, the radar opens as a table.
- [x] As a reader on a narrow screen, the radar opens as cards.
- [x] As a reader, a column of dashes is not shown.
- [x] As a reader, I am told which columns were left out and why.
- [x] As a reader, a release's name is not repeated by its creator column.
- [x] As a reader, a row has one control, not two.
- [x] As a maintainer, the tests do not depend on which view is showing.
- [x] Edge cases handled: an empty list, a list of one, a list where a quarter of the rows have a value.

### Non-goals
- The colour system and the remaining copy (Phase 3).
- Changing what the table shows about a release.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Fix the card and keep it as the default.** Rejected by the owner, and the right call: the card is a container for a summary, and the radar's job is comparison.
2. **Option B: Show every column always, and accept the dashes.** Rejected — a column of dashes says only that the benchmark was not published, which each dash already says.
3. **Option C (Selected): The table by default, and a column is shown when it is a column of data.** A benchmark column is kept when at least a quarter of the releases on screen carry a value for it, and the columns that were left out are named beneath the table.

### Design & Architecture
- `src/domain/catalog/columns.ts` *(new)*: `columnsWithValues`, `BENCHMARK_COLUMNS`, `hiddenColumnsNote`. The rule is computed for the rows on screen, so narrowing the list brings the column back.
- `src/components/ModelsPage.tsx`: the default view follows the viewport; the table's benchmark columns are computed rather than fixed; the row carries `data-release-id`; the chevron button is gone.
- `src/components/ModelsPage.tsx` (grid): the telemetry cells are short ("SWE", "Elo"), a cell with nothing in it is left out, and the card has one control.
- `tests/e2e/fixtures.ts`: a `RELEASE` hook — `[data-release-id]` — that names a release in either view, used by the smoke, radar, routing and accessibility suites.

### The view-independent hook

Twenty-odd assertions across four suites waited for `.model-intel-card`,
which is a view. Both the card and the row now carry `data-release-id`, and
the suites ask for "a release" instead. The visual and fingerprint suites
ask for a view explicitly, because they are about one.

---

## 3. Implementation & Validation

### Modified / Created Files
- `src/domain/catalog/columns.ts` *(new)* + `src/domain/catalog/__tests__/columns.test.ts` *(new)*: 6 tests.
- `src/components/ModelsPage.tsx`: the default view, the computed columns, the note, the row hook, the card's cells and controls.
- `tests/e2e/fixtures.ts`, `tests/e2e/smoke.spec.ts`, `tests/e2e/radar.spec.ts`, `tests/e2e/routing.spec.ts`, `tests/e2e/a11y.spec.ts`, `tests/e2e/visual.spec.ts`, `tests/e2e/fingerprint.spec.ts`: the view-independent hook.

### Verification & Testing
- [x] Unit tests — 202 passed
- [x] End-to-end — 86 passed
- [x] Typecheck, lint and production build pass
- [x] The bundle budget check passes
- [x] The radar was read by hand in both views

### A defect this uncovered

The table's compare button was an icon with no accessible name, and the
accessibility gate — which has no baseline — caught it as soon as the table
became the default. It now names the release it would add.

### Follow-ups
- Phase 3: the colour system, and the copy that is left.
- The `telemetry-strip` and `telemetry-card` styles are now unused and go in Phase 3.
