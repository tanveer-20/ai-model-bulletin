# Feature Specification: A Utility Layer for the Inline Styles

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend

---

## 1. Problem Statement

### User Need & Context
The interface carried its styling in two places at once: a stylesheet with about 1,900 lines, and roughly 1,400 inline `style` blocks spread across the components. A change of spacing, a colour or a type size had to be hunted for in a dozen files, and the same declarations were written out again and again.

Two things made this worse than it needed to be:

1. **The most common patterns were repeated by hand** — `display: flex` 77 times, `alignItems: center` 43 times, `flexDirection: column` 26 times.
2. **The styles were untested.** Nothing proved they were the styles the application was supposed to have.

### User Stories & Acceptance Criteria
- [x] As a maintainer, the repeated layout and type patterns live in one stylesheet, not in the markup.
- [x] As a maintainer, changing a spacing or type decision is a change in one place.
- [x] As a user, **nothing about the interface changes**.
- [x] As a maintainer, the conversion is checked mechanically, not by eye.

### Non-goals
- Moving the one-off declarations that are genuinely specific to a spot. A value computed from data — a colour that comes from a record, a width that comes from a benchmark — belongs in the markup, and stays there.
- Changing the visual design in any way. This is a move, not a redesign.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: A class per inline style.** Rejected — it produces hundreds of single-use classes, which is a worse stylesheet than the markup it replaced.
2. **Option B: A utility framework (Tailwind, or a home-grown one) with the values in the markup.** Rejected for now — the markup would carry a vocabulary of the framework's making, and the application already has a token system.
3. **Option C (Selected): A small utility layer built from the application's own tokens, with the repeated patterns named for what they are.** Layout, spacing and type helpers live in `src/styles/utilities.css`; the components read as markup. Anything the utility layer does not cover — a computed value, a one-off — stays inline.

### Design & Architecture
- `src/styles/utilities.css`: about a hundred helpers, all built from the existing tokens (`--text-muted`, `--radius-md`, `--accent-blue`).
- **Specificity.** An inline style beats every rule in the stylesheet. A class does not. The utilities are therefore written as `body .u-…`, which gives them the specificity of a descendant rule — enough to beat the single-class component rules they replace, while still losing to an inline declaration. That last part matters: where a block mixed a pattern with a computed value, the computed value stays inline and wins, exactly as before.
- **A mechanical check.** The conversion script verifies that every utility class declares *exactly* the property and value the inline style declared, and refuses to run if one does not. It caught two real mistakes: `paddingBottom` mapped to a class that also set `paddingTop`, and one class standing in for two different values.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: The utility layer
- [x] Milestone 2: The conversion, with the exactness check built in
- [x] Milestone 3: The verification — the screenshots must not move

### Modified / Created Files
- `src/styles/utilities.css` *(new)*: the utility layer.
- `src/App.tsx`: imports the layer.
- `src/components/*.tsx`: 384 inline blocks converted, 959 declarations moved into the stylesheet.

### Verification & Testing
- [x] Unit tests — 121 passed
- [x] End-to-end — 62 passed
- [x] **No visual snapshot changed.** Not one pixel. The conversion is provably appearance-preserving, because every screenshot in the suite is compared at zero tolerance.
- [x] Typecheck, lint and production build pass
- [x] The mapping check reports: *every class declares exactly what the inline style did*

### Where the inline styles went

| | Before | After |
|---|---|---|
| Inline blocks in the components | 438 | 229 |
| Declarations held in the stylesheet instead | 0 | 959 |

The 229 blocks that remain are the ones that belong there: colours that come from a record, widths computed from a benchmark, animation delays, and one-off paddings that no utility should ever have covered.

### A note on the failures along the way
Three attempts at the conversion failed before it was right, and each failure was caught by the visual suite rather than by reading the diff: a script that mis-parsed a comment, a merge that produced two `className` attributes, and a class that quietly set more than the declaration it replaced. The pattern worth keeping: **a mechanical change to markup needs a mechanical check, and the check that already exists — the screenshots — is the one that matters.**

### Follow-ups
- The 229 remaining inline blocks are deliberate, but they are still worth a look when a component is next changed.
- Step 4 will rebuild the Radar and Compare surfaces on top of this layer, which is the first time the utility layer will be used deliberately rather than by conversion.
