# Feature Specification: Real Controls, Legible Avatars & a Strict Visual Gate

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Accessibility

---

## 1. Problem Statement

### User Need & Context
The accessibility gate still carried a baseline, and the two rules it baselined were both real defects:

1. **The model card was an interactive control containing interactive controls.** A `div[role="button"]` wrapped the whole card, and the card contained Compare, Bookmark and Dossier controls. That is 41 `nested-interactive` violations (WCAG 2.1.1) — a keyboard user could not reach the buttons inside a control, and a screen reader announced a nest of controls.
2. **The author's initials were unreadable.** The feed renders white initials on a brand colour; for the lighter brands that is 2.1:1. The initials are decorative — the author's name sits next to them — but the text was still illegible.

Two things were also wrong with the *gate* itself:

3. **The visual tolerance was hiding changes.** At 0.1% of a 1440×900 frame, a 36px avatar is 0.08% — so a real colour change to every avatar in the feed passed unnoticed.
4. **The frames were not deterministic.** The live beacon pulses forever, so its phase changed the pixels of every capture.

### User Stories & Acceptance Criteria
- [x] As a keyboard user, I can reach every control on a model card, and the card's own action is a real control.
- [x] As a reader, the author's initials are legible.
- [x] As a maintainer, the accessibility gate has no baseline: any violation fails the build.
- [x] As a maintainer, the visual gate fails on a single changed pixel.
- [x] As a maintainer, two runs of the suite produce identical frames.

### Non-goals
- Moving the inline styles into the stylesheet; that is the next slice.
- The responsive shell — desktop rail, dock overlap, the compare grid on a small screen; the slice after that.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Keep the card as a button and move the inner controls out of it.** Rejected — the controls *belong* on the card; a card without a bookmark and a compare button is a worse product.
2. **Option B: Keep the card clickable and mark the inner controls `aria-hidden`.** Rejected — that hides functionality from assistive technology to satisfy a checker.
3. **Option C (Selected): The card is a container; its *name* is the control.** The card keeps its click-to-open behaviour as a mouse convenience, and the model name becomes a real button inside the heading — the pattern GitHub, Vercel and Linear use for cards. A keyboard user has the same path to the dossier, and the card is no longer an interactive control containing controls. The same treatment is applied to the saved-model tile in Settings.

For the avatars, a brand colour is chosen to be recognisable, not to carry white text. `readableBackground()` darkens it in the colour's own hue until the *measured* contrast with white clears AA, and the result is checked rather than calculated — because rounding the channels to whole numbers is enough to land a fraction short of the threshold.

### Design & Architecture
- **Cards**: `div` (no role, no tab index) → `h3 > button.model-card-open`, plus `button.card-inspect-link` and `button.model-tile-open` for the other actions.
- **Colour**: `src/utils/color.ts` — `parseHex`, `relativeLuminance`, `contrastRatio`, `readableBackground`.
- **Visual gate**: `maxDiffPixels: 0` with the browser emulating `prefers-reduced-motion: reduce`, so the application's own reduced-motion rules make every frame deterministic.
- **Accessibility gate**: no baseline at all.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: Restructure the model card and the saved-model tile
- [x] Milestone 2: Legible avatar initials
- [x] Milestone 3: Remove the accessibility baseline
- [x] Milestone 4: Make the visual gate exact and deterministic

### Modified / Created Files
- `src/components/ModelsPage.tsx`: the card is a container; the name is the control; the Dossier affordance is a button.
- `src/components/SettingsPage.tsx`: the saved-model tile follows the same pattern; the remove button gains an accessible name.
- `src/components/KnowledgeFeed.tsx`: the avatar initials are marked decorative and the background is darkened to carry white text.
- `src/utils/color.ts` *(new)* + `src/utils/__tests__/color.test.ts` *(new)*: the colour maths, with 8 tests.
- `src/App.css`: `.model-card-open`, `.model-tile-open`, and a reset for the Dossier button.
- `tests/e2e/a11y.spec.ts`: the baseline is gone; any violation fails.
- `tests/e2e/visual.spec.ts`: `maxDiffPixels: 0`.
- `playwright.config.ts`: the browser emulates `prefers-reduced-motion: reduce`.

### Verification & Testing
- [x] Unit tests — **102 passed**
- [x] End-to-end — **48 passed**, and identical across three consecutive runs
- [x] Accessibility — **every route is clean, in both themes**: no baseline remains, so any future violation of any rule fails the build
- [x] Typecheck, lint and production build pass
- [x] The visual baselines were regenerated and reviewed by hand — the live beacon renders normally, with no masking artefacts

### A bug the work found
The first implementation of `readableBackground()` scaled the colour by the square root of the luminance ratio, on the mistaken belief that luminance scales with the square of the factor. It scales linearly. The test caught it before it shipped: the result was 4.49:1 against a required 4.5:1. The implementation now darkens in measured steps and verifies the ratio it actually achieved.

### Follow-ups
- The 618 inline styles are still inline; moving them into the stylesheet is the next slice.
- The responsive shell — a desktop rail, the mobile dock overlap, the compare grid on a 390px screen, and safe-area insets — follows.
- HashRouter and the command palette follow that.
