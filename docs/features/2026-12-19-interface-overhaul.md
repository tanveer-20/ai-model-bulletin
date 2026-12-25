# Feature Specification: Interface Overhaul — Design for the Data We Have

- **Date**: 2026-12-19
- **Author**: Pair-Programming Session
- **Status**: In Progress
- **Scope**: Frontend

---

## 1. Problem Statement

### User Need & Context

FrontierRadar helps someone choose a language model. The interface was built as
if every release came with a full set of benchmark scores. Almost none do. The
result looks like a generic 2024 AI dashboard and hides the facts a reader can
actually use.

The audit below walked every route, every detail tab, both dialogs, the command
palette and the filter menu, on desktop (1211 × 908) and mobile (375 × 812).

**What the data holds (measured, 2026-12-19):**

| Field | Radar, 55 releases | Bundled catalogue, 48 releases |
|---|---|---|
| Name, creator, release date | 55 | 48 |
| Context window | 55 | 48 |
| Price (output) | — | 46 |
| Editorial copy (headline, strengths) | — | 18 |
| SWE-bench | 7 | — |
| GPQA Diamond | 16 | — |
| Any published score | — | 18 |
| Arena Elo | 0 | — |
| Output speed | 1 | — |

Name, creator, date, price and context are always there. A score is the
exception. The interface has to be good when no score exists and better when
one does.

### Shortcomings found

**Everywhere**

1. The layout assumes benchmarks. On the Radar table, the SWE-bench and GPQA
   columns are dashes for 48 and 39 of 55 rows and still take the widest slots.
2. The visual kit is the 2024 default: a slate near-black (`#0a0c10`), sky,
   indigo and purple accents, translucent glass cards with an inner glow, the
   system font, a monospace face for every figure, and every block in a rounded
   card.
3. A login screen stands in front of all content. "Explore as Guest" is the
   only path most readers have. "Admin Login" is for editors.
4. Creator "logos" are a letter in a tile (G, O, A). They read as placeholders.
5. Styling is spread across a 2,425-line `App.css`, four component sheets, a
   utility sheet and about 215 inline `style={{…}}` blocks.
6. Opening a release keeps the scroll position of the page you left, so the
   detail page opens halfway down.
7. Every command palette destination uses the same icon.

**Radar (`#/models`)**

8. The table's first column is a compare toggle. Names wrap to two or three
   lines, and the price column is clipped at the right edge at 1211 px.
9. Grid view on desktop is one column of tall cards. On mobile, one and a half
   releases fit in the first screen.
10. The staged-for-compare tray overflows the viewport on desktop and mobile and
    covers the list.
11. The header has three unlabelled icon buttons (sync, add, theme). Mobile
    shows a "Commands ⌘K" button on a device with no keyboard.

**Release detail (`#/models/:id`)**

12. The page opens on a centred letter tile, a centred title and, on mobile,
    three stacked full-width buttons. The first figure is below the fold.
13. The Benchmarks tab is shown when there is nothing to put in it. Specs &
    Cost repeats the context and price from the snapshot above it. Synced
    releases show placeholder values ("Transformer", "Commercial API") as if
    they were facts.
14. "More from Google" rows are centre-aligned, so names do not line up.

**Compare (`#/compare`)**

15. Six of seven benchmark rows, "Frontier stance" and "Best for" are dashes
    for all three releases in the default preset.
16. Modality shows raw strings such as `text+image+file->text`.
17. Preset names are hype ("Frontier Titans", "Open Weights Giants").

**Feed (`#/feed`) and Live (`#/live`)**

18. The feed is 146 AI-generated tutorials (for example "TGI vs vLLM") with full
    text inline in each card. Most are not about releases.
19. When the wire cannot be reached, Live shows sample entries with stale,
    invented headlines and vote counts.

**Settings, dialogs**

20. The sync-frequency select draws its chevron over its own text.
21. The Add dialog does not close on Escape and stays open after the route
    changes. It asks a reader for editorial prose ("How it beats its
    predecessor", "Frontier stance") they do not have. Its title is "Add New AI
    Model Drop".

### User Stories & Acceptance Criteria

- [ ] As a reader, the first screen of the Radar shows at least ten releases on
      desktop and five on mobile, each with creator, release date, price and
      context.
- [ ] As a reader, I never see a column, row, tab or chart that is empty for
      every release in view. A published score shows where it exists, with its
      source, and takes no space where it does not.
- [ ] As a reader, a release page shows its price and context in the first
      screen on mobile.
- [ ] As a reader, I can open the catalogue without passing a login screen.
- [ ] As a reader, every dialog closes on Escape and on navigation.
- [ ] As a reader, the interface has one deliberate visual identity, in light
      and dark, that does not read as a template.
- [ ] Edge cases: a release with no price, no editorial copy, no scores; a
      catalogue that never synced; reduced motion; keyboard-only use; 375 px.

### Non-Goals

- The domain layer (`src/domain/`), the sync pipeline and the Supabase schema.
  The rules stay; only what renders them changes.
- New data sources or new benchmarks.
- Rewriting the 146 feed articles. The feed's presentation changes; its content
  does not.

---

## 2. The Best Approach

### Evaluated Alternatives

1. **Re-skin the tokens.** Change colours, fonts and radii in `index.css`,
   leave the layouts. Rejected: the problem is structural. A restyled column of
   dashes is still a column of dashes.
2. **Redesign each page around the always-present fields (Selected).** Price,
   context, release date and creator carry every layout. Scores are an
   annotation that appears only where published. A new token layer replaces
   the old one, and the old stylesheets are deleted rather than overridden.
3. **Hide releases without scores.** Rejected: it would hide 37 of 55 releases
   and the newest ones in particular, which is what a reader comes for.

The visual direction is chosen by prototype before any production code
changes: three competing directions built on the real catalogue, compared side
by side, one picked.

### Design & Architecture

- **Data Models / Types**: none change. Presentation reads `ModelEntry` and the
  existing domain functions (`applyFilter`, `columnsWithValues`, the compare
  rows).
- **Component Hierarchy**: `AppNav`, `ModelsPage`, `ModelDetailPage`,
  `ComparePage`, `KnowledgeFeed`, `LiveWireFeed`, `SettingsPage`, the dialogs
  and `LoginPage` are rebuilt in place.
- **State Management & Persistence**: unchanged, except dialogs close on route
  change and the scroll position resets on navigation.
- **UI & UX Details**: the chosen direction, below.

### Chosen Direction (picked 2026-12-25)

Prototype D, rebuilt on Apple's Human Interface Guidelines, with one change
the reader asked for: no generated art. Every image is a real logo.

- **Two layers.** Content is opaque. Glass is only the floating controls: the
  navigation, the sort control and the search field. Glass refracts in
  Chromium (`backdrop-filter: url(#…)`), is frosted elsewhere, and is solid
  under `prefers-reduced-transparency` and `prefers-contrast: more`.
- **Real logos.** A release carries the mark of its model family, else of its
  lab (`src/domain/brands.ts`, files in `src/assets/logos`). Marks are not
  recoloured or redrawn. A lab we hold no mark for shows its initial on a plain
  tile.
- **Colour** comes from the logos. Controls stay monochrome.
- **Releases page.** The newest release as the opening, the ten before it as a
  shelf, then every release in one list, then a year of releases by week. The
  separate card and table views are gone: one list serves both widths.
- **Release detail is a sheet** over the page it was opened from, still at
  `#/models/:id`. On a phone it has medium and large detents.
- **Never a placeholder as a fact.** "No price", "No score" and "Unknown" are
  words, missing values sort last in both directions, and the values synced
  releases are padded with ("Transformer", "Commercial API", 8,192 tokens) are
  not shown. Live shows an empty state, not invented headlines, when a source
  is unreachable.
- **No login wall.** Editors sign in from Settings.
- **Motion** explains where something came from: the logo travels from the row
  into the sheet, rows slide to their new place on a sort. All of it can be
  interrupted, and none of it runs under `prefers-reduced-motion`.

---

## 3. Implementation & Validation

### Tasks & Milestones

- [x] M0: Three prototypes on the real catalogue; pick one.
- [x] M1: New token layer and app shell; delete the old global styles.
- [x] M2: Radar.
- [x] M3: Release detail.
- [x] M4: Compare.
- [x] M5: Feed and Live.
- [x] M6: Settings, dialogs, command palette, entry without a login wall.
- [x] M7: Dialog and scroll bugs; regenerate visual snapshots; full e2e pass.

Each milestone ends with `npm.cmd run build`, `npm.cmd run lint`, the unit
tests and a screenshot check on desktop and mobile before the next starts.

### Modified / Created Files

- Added: `src/domain/brands.ts`, `src/domain/catalog/{order,present}.ts`,
  `src/services/motion.ts`, `src/assets/logos/`, and the components `BrandMark`,
  `Glass`, `Segments`, `ReleaseSheet`, `ReleaseYear`, `SignInDialog`, `Dialog`,
  each page with its own stylesheet.
- Rewritten: `index.css`, `App.tsx`, `AppNav`, `ModelsPage`, `ComparePage`,
  `CompareMatrix`, `KnowledgeFeed`, `LiveWireFeed`, `SettingsPage`, the dialogs,
  `CommandPalette`, and the Playwright specs with their snapshots.
- Removed: `App.css`, `styles/utilities.css`, `ModelDetailPage`, `RadarToolbar`,
  `CompareMatrix.css`, `LoginPage`, `MeasurementValue`.

### Verification & Testing

- [x] Unit tests pass (`npm.cmd test`)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Playwright e2e, a11y and regenerated visual snapshots pass
- [x] Desktop and mobile screenshots of every route reviewed
