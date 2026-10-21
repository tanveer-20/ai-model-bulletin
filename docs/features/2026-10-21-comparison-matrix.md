# Feature Specification: The Comparison as a Matrix

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Domain

---

## 1. Problem Statement

### User Need & Context
The showdown was three cards side by side, each with its own stack of values. Answering the only question that matters — *which of these should I use?* — meant holding one card's price in your head while reading the next, then scrolling back up to check the benchmark. The three columns were visually adjacent and logically unrelated.

Three concrete faults came with it:

1. **The bars were scaled to a fixed maximum.** Output speed was drawn against 160 tokens per second, so a model doing 400 and a model doing 180 both rendered as a full bar. The bar carried no information.
2. **A missing measurement looked like a low one.** There was no way to tell "nobody has published a SWE-bench score for this" from "this model scores badly".
3. **On a phone it was unusable.** The grid was three columns wide and clipped, with the second column cut through the middle of a word.

### User Stories & Acceptance Criteria
- [x] As a reader, I can scan *across* a row and see every model's value for one attribute.
- [x] As a reader, I can see which model wins each row, and only when the comparison is real.
- [x] As a reader, a value nobody has published shows as a dash, and never wins a row.
- [x] As a reader, a bar means something: it is scaled to the best value in that row.
- [x] As a reader on a phone, the comparison stacks instead of clipping.
- [x] As a reader, I can see where each model's reading came from — live, cached or curated.
- [x] Edge cases handled: a tie, a single model, an unknown measurement, a model with no links.

### Non-goals
- Changing the look of the application. This is a change of structure within the existing visual language.
- A sortable table, a downloadable comparison, or saved comparisons.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Keep the cards, put the attributes in the same order in each.** Rejected — it lines up the eye but not the page: the reader still reads down three columns.
2. **Option B: A real `<table>` element.** Rejected as the primary structure — a table fights the sticky label column and the bar cells, and the application is a grid everywhere else.
3. **Option C (Selected): A grid that behaves like a table.** Attributes run down the side, models across the top, the label column and the model header stay put while the body scrolls. The rows are *data*, so the rules about them are testable without rendering anything.

### Design & Architecture
- `src/domain/compare/rows.ts`: the rows, the winner rule and the cell builder — all pure, all unit tested.
- `src/components/CompareMatrix.tsx`: the rendering. It knows nothing about which value wins; it asks the domain.
- **The winner rule.** A cell wins a row only if it is the single best *known* value. An unknown value never wins, and a tie is not a win. On a price row, less is more.
- **Bars** are scaled to the best value in the row, so the fastest model fills the bar and the others are in proportion to it.
- The wide screen gets the matrix; a narrow screen keeps the stacked cards, because three columns do not fit on a phone.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: The rows and the winner rule, as domain logic with tests
- [x] Milestone 2: The matrix component and its styles
- [x] Milestone 3: The page keeps the cards for narrow screens
- [x] Milestone 4: Prices, context windows and output limits written for people

### Modified / Created Files
- `src/domain/compare/rows.ts` *(new)*: the comparison rows, `pickWinner`, `buildCells`, `groupRows`.
- `src/domain/compare/__tests__/rows.test.ts` *(new)*: 12 tests, including the tie, the unknown value and the bar scale.
- `src/components/CompareMatrix.tsx` *(new)*: the matrix.
- `src/components/CompareMatrix.css` *(new)*: its styles.
- `src/components/ComparePage.tsx`: the matrix for wide screens, the cards for narrow ones.

### Verification & Testing
- [x] Unit tests — 135 passed
- [x] End-to-end — 60 passed
- [x] Typecheck, lint and production build pass
- [x] The matrix was reviewed by hand at both widths

### A bug the visual suite caught
The group headers — "OVERVIEW", "PRICE", "CAPABILITY" — were given `display: contents` along with the rows, which dissolved their box. The group title then became an anonymous grid item, occupied the first column of its row, and pushed every attribute and every value one column to the right. The page still rendered, and no test failed; only the screenshot showed it. The fix was to let the group header keep its own box and span the full width.

### Follow-ups
- The Radar, the Feed and the Live Wire are the rest of Step 4.
- The matrix has no sorting yet; the rows are in a fixed, deliberate order.
