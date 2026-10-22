# Benchmark Columns That Survive the Flood

**Date:** 2026-10-22
**Commit:** (this one)
**Kind:** feature amendment + defect fix (`columnsWithValues` rule)
**User trigger:** "_why are benchmarks not available???????_"

---

## 1. Problem Statement

The radar's core question — *what is new, and what did it measure?* — was
asked against a default view that showed **no benchmark columns at all**.
The user read that as "benchmarks are not available", and in the rendered
UI nothing disagreed with them: no column, no count, only a footnote
*sitting after the table*, invisible until a scroll most readers never make.

### Acceptance criteria

- A benchmark column with published figures appears on the default view
  wherever those figures sit in the sort order.
- Narrowing the list may never *remove* a column the reader was narrowing
  toward.
- The reason any column is absent is stated *before* the table, with
  counts, not after it.
- Nothing is invented: a column with `0` published figures stays hidden;
  dash cells mean "not published", and every shown number is sourced.

### Non-goals

- No fabricated benchmark data; the verification pass's verdicts stand
  (7 SWE-bench readings, 1 Speed reading, 0 Arena Elo readings in the
  48-release bundled catalogue).
- No colour, layout, or dependency changes.

---

## 2. Evidence — what the catalogue actually carries

Probe through the app's own composition seam
(`composeCatalog({ bundled: withCuratedProvenance(INITIAL_MODELS), synced: bundle })`):

| Reading          | Measured entries | Of total |
|------------------|------------------|----------|
| SWE-bench        | **7**            | 48       |
| Arena Elo        | **0**            | 48       |
| Speed (tok/s)    | **1**            | 48       |

Sorted newest-first, the **top 36 rows — the default viewport — contain
exactly one** measured entry, because the newest releases are sync-tracked
endpoints and OpenRouter publishes prices and context, not benchmark
scores.

## 3. Root Cause — "Why it's happening"

`columnsWithValues` in `src/domain/catalog/columns.ts` kept a column only
when `withValue * 4 >= models.length`, **evaluated on `visible` — the
36-row `filteredModels.slice(0, displayLimit)`** in
`src/components/ModelsPage.tsx`. Two consequences:

1. **A sort chose the data.** Launch-date-newest puts all-tracked rows at
   the top, so the default slice held 1 measured row → 1×4 < 36 → every
   benchmark column hidden, regardless of the 7 honest readings deeper in
   the same list.
2. **A footnote answered for it.** `hiddenColumnsNote` rendered after the
   table, past the scroll horizon, and named no counts.

(The earlier deployed state — the user's browser holding ~77 sync-tracked
releases — hid the columns through the same proportional bar, since 7
curated readings against ~77 rows fail any fraction.)

---

## 4. The Fix

**Files changed**

| File | Change |
|------|--------|
| `src/domain/catalog/columns.ts` | Rule rewritten: scope moved off the viewport slice onto the reader's *filtered list*; visibility bar becomes **floor OR share** (`withValue >= 3 \|\| withValue × 4 >= total`); `hiddenColumnsNote(hidden, models)` now distinguishes "no published figures yet" (count 0) from "published for N of M releases" per hidden column. |
| `src/components/ModelsPage.tsx` | `shownColumns` memo computes on `filteredModels` (deps: `[filteredModels]`; the now-unused `visible` slice variable removed); the note paragraph moved **above the table**, inside the table-view branch only. |
| `src/domain/catalog/__tests__/columns.test.ts` | Cases rewritten for both bars: drops the all-dash column, keeps at the floor (3), drops 1-value curiosities on wide and 12-row lists, keeps values that sit "past the fold", shows the column on a narrowed 7-row list with 2 readings (the share bar), counts in the note text. 9 cases, all passing. |
| 2 baselines | `models-table-desktop-chrome-win32.png`, `models-table-mobile-chrome-win32.png` — regenerated and **both eyeballed**. |

### Why "floor OR share" and not one bar

- **Floor (3):** on the wide radar a handful of sourced readings beside
  honest dashes *is* the state of the market; requiring a quarter of 48+
  rows let releases that publish no benchmarks outvote the catalogue's
  own measurements. With 7 readings the SWE-bench column now shows by
  default — and, crucially, still shows in a browser that has synced
  ~77 tracked releases.
- **Share (¼):** the absolute floor reversed into its own paradox — a
  reader filtering to "Sol" (7 releases, 2 measured) made the column
  *vanish* at the moment they reached for it. The share bar keeps
  narrowing productive: 2 of 7 clears a quarter; 1 of 35 never does.
- **Scope = the filtered list:** a sort and a scroll batch choose *where
  rows sit*, not what the columns are. Only the reader's own filters
  legitimately change the list the rule is computed on.

### What each state now renders

| State | Table |
|-------|-------|
| Default, 48 releases | SWE-bench column with 7 sourced readings (e.g. GPT-5.6 Sol 64.6%) beside muted dashes; note above the table: "Hidden columns — Arena Elo: no published figures yet · Speed: published for 1 of 48 releases" |
| Search "Sol" (7 of 48) | SWE-bench column with 2 readings (64.6%, 58.6%); note reduces to the two zero-reading columns |
| A list with no figures at all for a key | that key stays hidden and is named in the note — never invented |

### Cache / self-healing

No stored state is involved: the rule is computed per render from the
composed catalogue, so the user's ~77-release synced browser picks the
column up on next view with no sync or migration required.

---

## 5. Verification

- `npm.cmd run test` — 208 unit tests pass (20 files), including the 9
  rewritten `columns` cases.
- `npm.cmd exec -- playwright test` — 86 passed against the production
  preview on port 4173.
- Baselines: only the two `models-table-*` snapshots churned (rule affects
  narrowed views, whose states are covered by tests); both regenerated
  images were reviewed by eye in full — column placement between Creator
  and Context, honest dashes, note copy and wrap on mobile.
- Probe (`test-results/audit/swe-column-measured.png`): default-table
  column presence + sourced values in the narrowed "Sol" view confirmed
  against the built bundle.
- `npm.cmd run typecheck`, `npm.cmd run lint` (no new warnings — the two
  reported are pre-existing), `npm.cmd run build`, `npm.cmd run
  bundle:budget` (149.9 kB of 200 kB) — all clean.
