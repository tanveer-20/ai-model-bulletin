# Feature Specification: Responsive Shell — a Rail on Desktop, a Dock on Mobile

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Accessibility

---

## 1. Problem Statement

### User Need & Context
The rendered audit found that the application behaved like a phone layout stretched across a desktop, and that the phone layout itself was broken:

1. **The comparison was unusable on a phone.** `ComparePage` set `gridTemplateColumns` as an *inline style*, which overrode the stylesheet's narrow-screen rule. Three models were squeezed side by side into 390px: the second column was cut mid-word and the third was entirely off-screen.
2. **There was no desktop navigation at all.** A floating dock sat at the bottom of a 1,400px page. On a wide screen the application had no persistent place to navigate from, which is the first thing a top-end application provides.
3. **The navigation overlapped the content.** The dock had no reserved space, so the last row of a long page could be trapped underneath it, and on a notched phone it sat over the home indicator.
4. **A control was sized to the toolbar rather than to its content** — the sort dropdown was a 1,400px-wide select.
5. **The telemetry strip consumed the first screen on a phone**: four full-width cards stacked, pushing every model below the fold.
6. **A header put its title and its actions on one line**, so on a phone the action was clipped off the edge.

### User Stories & Acceptance Criteria
- [x] As a phone reader, I can read a three-way comparison without horizontal clipping.
- [x] As a desktop reader, I have a persistent rail to navigate from, and the content steps aside for it.
- [x] As a reader on a notched phone, the navigation clears the home indicator and the last row of a page is reachable.
- [x] As a reader, the sort control is the size of a control, not the width of the page.
- [x] As a phone reader, the telemetry strip is two columns, so models are visible on the first screen.
- [x] As a reader, a header's action is never clipped off the edge.
- [x] Edge cases handled: a phone, a tablet, a wide desktop, light and dark themes.

### Non-goals
- Moving the inline styles into the stylesheet; that is the next slice.
- HashRouter and the command palette; the slice after that.
- Rebuilding the Radar and Compare surfaces; Step 4.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Keep the dock, fix the compare grid.** Rejected — it leaves the desktop without navigation, which is the larger of the two problems.
2. **Option B: Render a rail *and* a dock, showing one or the other.** Rejected — two navigation landmarks, two copies of every destination in the document, and duplicated state.
3. **Option C (Selected): One navigation, two presentations.** A single `<nav>` that the stylesheet presents as a rail down the left on a wide screen and as a floating dock along the bottom on a narrow one. One landmark, one set of destinations, one source of truth.

For the comparison grid, the column count moved out of the inline style and into a custom property that the stylesheet owns, so the narrow-screen rule can finally apply.

### Design & Architecture
- `src/components/AppNav.tsx`: the one navigation. `src/components/nav/items.ts`: the destinations, shared by every presentation.
- The wide-screen presentation is written *after* the base rules, because a media query adds no specificity and a later plain rule would otherwise win.
- The compare grid: `--compare-columns` on the element, `grid-template-columns: repeat(var(--compare-columns, 1), minmax(0, 1fr))`, and a single column below 900px.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: One navigation with two presentations
- [x] Milestone 2: The compare grid belongs to the stylesheet
- [x] Milestone 3: Reserve space for the navigation, and clear the home indicator
- [x] Milestone 4: Size controls to their content
- [x] Milestone 5: The telemetry strip and the header on a phone

### Modified / Created Files
- `src/components/AppNav.tsx` *(new)*: the single navigation.
- `src/components/nav/items.ts` *(new)*: the shared list of destinations.
- `src/components/BottomNav.tsx` *(deleted)*, `src/components/AppRail.tsx` *(never committed)*: folded into `AppNav`.
- `src/App.tsx`: renders `AppNav` and an `.app-main` wrapper.
- `src/App.css`: the navigation rules and their wide-screen presentation; the compare grid; the reserved space; the control sizing; the phone refinements.
- `src/components/ComparePage.tsx`: the inline grid style replaced by the custom property.
- `src/components/ModelsPage.tsx`: the sort control sized by class.

### Verification & Testing
- [x] Unit tests — 102 passed
- [x] End-to-end — 48 passed, stable across consecutive runs
- [x] Accessibility — every route still clean in both themes, with no baseline
- [x] Typecheck, lint and production build pass
- [x] The visual baselines were regenerated and reviewed by hand at both widths, in both themes

### A note on how this was built
Several stylesheet edits were first attempted with a script that rewrote rule blocks. One of those scripts mis-parsed a comment and left the file damaged; it was detected by the build failing, restored from git, and the changes were redone with precise edits. The lesson is recorded here because the stylesheet is now the file most likely to be edited by tooling: **a stylesheet should be edited with the editor, not with a script that assumes a comment shape.**

### Follow-ups
- The 618 inline styles are still inline; moving them into the stylesheet is the next slice, and it is what makes the rest of the layout work maintainable.
- HashRouter and the command palette follow that.
- The compare surface itself is still three parallel cards rather than an aligned matrix; that is Step 4.
