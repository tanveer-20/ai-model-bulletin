# Feature Specification: The Radar — One Row of Controls

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Domain

---

## 1. Problem Statement

### User Need & Context
The radar opened with **four bands above the catalogue**: a telemetry strip, a search bar with a view switch, a row of creator chips, and a row of category pills. On a 900px-tall screen the reader scrolled past the top of the interface to reach the releases themselves, and the two chip rows fought each other for the same horizontal space.

Worse, the chips answered **four different questions in one place**. A category said what a model *is*; a creator said who made it; "New drops" said how old it was; "Saved" said something about the reader. And one of them — "Azure Foundry" — was not a category at all: it was a list of four creator names wearing a category's label.

The rules behind the chips also lived inside the component, where nothing could test them.

### User Stories & Acceptance Criteria
- [x] As a reader, the catalogue starts higher on the screen.
- [x] As a reader, everything that narrows the catalogue is in one place, with the count of what is showing.
- [x] As a reader, the filters tell me what each one would show.
- [x] As a reader, I can clear the filters in one move.
- [x] As a maintainer, the filtering and sorting rules are testable without rendering.
- [x] As a reader, every release says where its reading came from.
- [x] Edge cases handled: a filter that matches nothing, a search that matches nothing, a tie in the counts.

### Non-goals
- Saving filters, sharing a filtered view, or remembering them between visits.
- Changing the telemetry strip, which stays as it is.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Keep the chips, but move them into one scrolling row.** Rejected — it tidies the layout without fixing the confusion of four kinds of question in one row, and a scrolling row of chips is still a scrolling row of chips.
2. **Option B: A drawer of filters, opened by a button.** Rejected for now — it hides the state of the interface; the reader cannot see what is narrowing the catalogue.
3. **Option C (Selected): One row of controls, with the narrowing behind a single filter control that shows what is active.** The search stays visible (it is the most-used control), and the category, creator and recency facets move into one popover that shows the count each facet would show. The count of results sits at the end of the row.

The rules moved to `src/domain/catalog/filter.ts` as pure functions, so the facet counts and the filtered list are computed by the same code — they cannot disagree.

### Design & Architecture
- `src/domain/catalog/filter.ts`: `RadarFilter`, `applyFilter`, `sortModels`, `creatorFacets`, `categoryFacets`, `isNewRelease`.
- `src/components/RadarToolbar.tsx`: search, filter popover, sort, view switch, result count.
- The facets are now honest: a category is a category, a creator is a creator, "New drops" is thirty days, "Saved" is the reader's own list, and "Free access" is about free access — replacing the "Azure Foundry" chip that was really a creator list.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: The filtering and sorting rules, as domain logic with tests
- [x] Milestone 2: The toolbar and the filter popover
- [x] Milestone 3: The radar page wired to them
- [x] Milestone 4: End-to-end coverage of searching, filtering, clearing and escaping

### Modified / Created Files
- `src/domain/catalog/filter.ts` *(new)*: the rules.
- `src/domain/catalog/__tests__/filter.test.ts` *(new)*: 16 tests.
- `src/components/RadarToolbar.tsx` *(new)* + `src/components/RadarToolbar.css` *(new)*.
- `src/components/ModelsPage.tsx`: the four bands replaced by the toolbar; the inline filtering removed.
- `tests/e2e/radar.spec.ts` *(new)*: 5 tests at both viewports.

### Verification & Testing
- [x] Unit tests — 166 passed
- [x] End-to-end — 70 passed
- [x] Typecheck, lint and production build pass
- [x] The radar was reviewed by hand at both widths

### Follow-ups
- The Feed and the Live Wire are the rest of Step 4.
- The telemetry strip is the remaining band above the catalogue; it is worth folding into the header next.
