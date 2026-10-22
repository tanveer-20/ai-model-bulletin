# Feature Specification: Final Sweep — Colour With a Job Everywhere, and an End to Placeholder Cards

- **Date**: 2026-10-22
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Data Sync

---

## 1. Problem Statement

### User Need & Context

After Phases 1–4 the user reviewed the app and said the colour theming still
read as AI slop. They were right, and a full audit of every surface in the
running app — radar table and grid, detail, compare, live wire, feed,
settings — found where the slop actually lived. It was not only paint; the
worst of it was **template copy the sync mapper itself was still inventing**:

- Every synced release was given `predecessor: "Prior Revision"`,
  `badge: "100% Free Endpoint"` (or "Live Synced" / "Live Reasoning Drop"),
  and an editorial card that literally said *"No editorial comparison has
  been written for this release."* — a sentence that describes the absence
  of itself, rendered under a heading ("Why it beats Prior Revision") built
  from the placeholder.
- The detail page rendered those empty cards faithfully, plus skeleton
  pills, a saturated creator-coloured avatar with a glow, a filled blue
  "Try It" CTA, per-tab and per-section coloured icons, and a Showdown tab
  of four empty paragraphs.
- The compare matrix and every avatar rail filled squares with raw
  `creatorLogoColor` hexes — hot pink on near-black is the generated look.
- The theme's grey text tokens were slate-blue (`#94a3b8`-family), so every
  muted label in the app carried a cool tint.
- Leftover indigo (a fourth accent with no job): the compare count chip,
  detail section icons, form labels, benchmark bar palette (one colour per
  metric), the successor block.
- The sync toast celebrated: "x new model drops auto-indexed!", and the
  feed carried the "Zero fluff" tagline plus a blue "Pro Tip" callout.
- The radar card repeated "Free" as a chip above a price cell that already
  says Free.

### User Stories & Acceptance Criteria
- [x] As a reader, no element is coloured unless the colour says something: interactive (blue), attention (amber), winner (green), maker (the small creator dot).
- [x] As a reader, an empty section does not exist — no "no editorial comparison" cards, no skeletons, no empty Showdown tab.
- [x] As a reader, badges state facts that are true ("Free endpoint"), not invented claims ("100% Free Endpoint").
- [x] As a reader, counts are facts, not decorated ("48 releases" is muted; the sync toast says "1 release indexed", once, plainly).
- [x] As a reader, the greys are grey — the slate-blue cast is gone from both themes.
- [x] As a maintainer, the mapper no longer emits placeholders, so future syncs cannot reintroduce them.

### Non-goals
- Renaming the "Open Community" creator label (data-vocabulary, tracked with the ADR 0006 work).
- Changing the token hues of backgrounds and accents (plan D3); only the text-grey family was neutralised, because *that* was the slop's basecoat.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: repaint the detail page.** Rejected — the pink glow avatar and the placeholder cards are symptoms; fixing paint over generated copy would be cosmetically re-slopping.
2. **Option B: gut the detail page.** Rejected — the layout is fine; the content, fills and icons are the problem.
3. **Option C (Selected): stop inventing content, and let colour appear only at the point of meaning.** The mapper emits empty strings instead of placeholder sentences; the UI then skips sections with nothing to say. Fills and glows become neutral; the small creator dot alone keeps the maker's hue.

### Design & Architecture
- **The source** — `src/domain/catalog/legacy.ts`: `predecessor: ''`; badge is `'Free endpoint'` when the tier is free, `''` otherwise; `beatsPredecessor` and `competesWithFrontier` are emitted empty. The committed snapshot `src/data/liveSyncedCatalog.json` was cleaned in place: 120 fields across 30 entries.
- **The screen skips silence** — `ModelDetailPage.tsx`: Key Breakthroughs, Why-it-beats, Strengths/Limitations and Ideal Use Cases render only when they have entries; the Showdown tab is filtered out unless the release has stance or comparison text; the hero avatar is `--bg-tertiary` with the primary text colour; the title uses `displayName()`; the badge chip renders only when non-empty; "Try It" becomes an outline "Open" link; the benchmark bars are one emerald, the per-metric palette is gone; vendor hexes (`#D97706`, `#10A37F`) and the swords emoji leave the Showdown cards.
- **The frame** — `index.css`: `--text-muted` / `--text-secondary` become neutral greys in both themes (dark `rgba(153,153,153,.85)` / `rgba(226,226,226,.72)`; light `#6d6d6d` / `#4a4a4a`). Contrast holds (the a11y suite passes unmodified in both themes).
- **The rails** — `CompareMatrix`, compare add-list, settings tiles: neutral avatar squares; creator colour survives only in the small dot next to the creator name on cards, rows and cell labels.
- **The chrome** — `App.tsx`: both sync toasts are factual and sparkle-free ("1 release indexed" / "Catalog verified: 30 releases live"); the radar heading loses its Sparkles glyph; the feed loses its tagline and gets an amber "Tip:" callout instead of a blue "Pro Tip"; the live wire's per-row flame counts are muted; the radar's duplicate green "Free" chip is removed; the compare chip is the new neutral `.count-pill`; "3/3 RELEASES" placeholder copy reads "Add a release to compare (…)" and "Clear comparison"; the settings page says Catalogue Sync / Sync frequency / Manual sync / "Add a custom release".
- **Dead styles** — the `.card-inspect-link` blocks are removed; `.action-icon-btn` stays (still used by the modals, the toolbar and settings); `.pricing-card.free` keeps its green border and loses its gradient; `.model-tile-avatar` and `.compare-matrix-avatar` carry neutral defaults.

---

## 3. Implementation & Validation

### Modified / Created Files
- `src/domain/catalog/legacy.ts`, `src/data/liveSyncedCatalog.json` — the placeholder engine is switched off at both ends.
- `src/components/ModelDetailPage.tsx`, `ComparePage.tsx`, `CompareMatrix.tsx` + `.css`, `LiveWireFeed.tsx`, `KnowledgeFeed.tsx`, `ModelsPage.tsx`, `SettingsPage.tsx`, `AddCustomModelModal.tsx`.
- `src/App.tsx`, `src/App.css`, `src/index.css`.
- `tests/e2e/smoke.spec.ts`, `tests/e2e/visual.spec.ts-snapshots/*` (regenerated, `maxDiffPixels: 0`).

### Verification & Testing
- [x] Every surface was screenshotted, read, and corrected — then re-checked against the production build, not just the dev server (which was serving stale modules during the audit).
- [x] Unit tests — 202 passed
- [x] End-to-end — 86 passed on a clean re-run after baseline regeneration
- [x] Typecheck, lint and production build pass
- [x] The bundle budget check passes (within 200 kB gzipped)
- [x] The snapshot diff is surgical: exactly the 150 placeholder lines in the catalogue JSON

### Defects found during the sweep

1. **The compare chip lost its paddings — a regression from Phase 3.** Deleting the beacon's CSS had orphaned a still-referenced class: the "n/3 releases" chip wore `.telemetry-beacon`, so removing the style strip left an unstyled pill. Fixed by giving the chip its own `.count-pill` class (shape in CSS, colour at the call site, now neutral).
2. **The smoke test asserted an empty tab.** It required the Showdown tab on the first release, which has no commentary — the test was pinning the placeholder. It now asserts the three tabs every release has, and that Showdown is absent where there is nothing to read.

### Follow-ups
- "Open Community" as a creator label needs a data-level vocabulary decision (rides with ADR 0006).
- Staleness policy per metric (prices vs benchmarks) — open question from the verification work.
- Curated entries for the seven removed never-released releases, which auto-carry sources.
