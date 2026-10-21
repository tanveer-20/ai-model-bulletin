# Feature Specification: The Interface Earns Its Colour — Phases 3 and 4, The Frame and the Other Surfaces

- **Date**: 2026-10-22
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend
- **Plan**: `C:\Users\Admin\.opencode\plan\frontierradar-ui-polish.md`

---

## 1. Problem Statement

### User Need & Context

With the radar saying what it had to say, the frame around it was the last
thing that read as generated.

Colour was used as a **palette** rather than as a language: the live wire's
three tabs wore amber, indigo and emerald for no reason but that the colours
were there; the compare page's four presets did the same; the feed gave
every article a different coloured circle. Six accents meant six meanings,
which means none of them.

The vocabulary had the same problem. "Model intelligence" in the navigation,
"foundation architectures" for a list of models, "architectures" for the
things being compared, "dossier" for a page, and "Clear Showdown" for a
button that clears a comparison.

And two styles were now dead: the tile row's styles, and the beacon's.

### User Stories & Acceptance Criteria
- [x] As a reader, colour means something: interactive, attention, winner, maker.
- [x] As a reader, the tabs of a source list are not a rainbow.
- [x] As a reader, the article's author mark is the same for every article.
- [x] As a reader, the words on the screen are plain words.
- [x] As a maintainer, the styles of removed things are removed with them.
- [x] Edge cases handled: an article with a colour that fails contrast.

### Non-goals
- Changing the token hues (the plan's D3).
- Rewriting the editorial voice of the curated catalogue — that is content, not chrome.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Keep the multi-coloured tabs and presets.** Rejected — a colour with no meaning is noise, and noise is what made the surface look generated.
2. **Option B: Remove every accent.** Rejected — the showdown's green "BEST" row and the free-tier green are doing real work; colour that means something is the point.
3. **Option C (Selected): Three accents, each with a job.** Interactive (blue), attention (amber — the reader's own marks), winner (green — the best value in a row, as the showdown already does). The creator keeps its colour, because there it identifies the maker. Everything else is monochrome.

### Design & Architecture
- `src/components/LiveWireFeed.tsx`: the three tab icons are one colour; the sample banner is gone, because the note above it and the tab badges already said the same thing twice.
- `src/components/ComparePage.tsx`: the presets are one colour; "3/3 RELEASES", "A side-by-side of coding scores, reasoning limits and cost.", "No releases staged for comparison".
- `src/components/KnowledgeFeed.tsx`: the body is body text (1rem/1.7, was 0.88rem/1.65); the author mark is one neutral circle rather than a different colour per article.
- `src/components/AppNav.tsx`: "Models, measured".
- `src/components/RadarToolbar.tsx`, `src/components/ModelsPage.tsx`: the search placeholder and the empty state say "models" and "releases", not "architectures".
- `src/App.css`, `src/index.css`: the tile row's styles, the beacon's style and the pulsing dot are removed.

---

## 3. Implementation & Validation

### Modified / Created Files
- `src/components/LiveWireFeed.tsx`, `src/components/ComparePage.tsx`, `src/components/KnowledgeFeed.tsx`, `src/components/AppNav.tsx`, `src/components/RadarToolbar.tsx`, `src/components/ModelsPage.tsx`.
- `src/App.css`, `src/index.css`: the dead styles.
- `tests/e2e/visual.spec.ts`, `tests/e2e/smoke.spec.ts`: the feed's articles are waited for.

### Verification & Testing
- [x] Unit tests — 202 passed
- [x] End-to-end — 86 passed
- [x] Typecheck, lint and production build pass
- [x] The bundle budget check passes
- [x] Every surface was read by hand

### Two defects this uncovered

1. **The feed's baseline was an empty feed.** The visual test waited for the
   heading and a fixed moment, and the article library is fetched when the
   feed opens — so the baseline had captured the loading state, and the
   headline count read "0 articles". Both the visual and the smoke suites now
   wait for an article.
2. **The author mark failed contrast.** It had been given the accent blue
   with white text, which is legible in the light theme and not in the dark
   one. It is now a neutral circle with the secondary text colour.

### Follow-ups
- The `card-inspect-link` and `action-icon-btn` styles are now partly unused and can go with the next pass.
- The settings page still carries the older register ("Manual Verification", "Zero-Cost Testing APIs" was already removed).
