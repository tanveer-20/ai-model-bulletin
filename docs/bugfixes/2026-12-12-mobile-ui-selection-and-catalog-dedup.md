# Bug Record: Mobile UI Selection, Layout Polish, and OpenRouter Catalog Deduplication

- **Date**: 2026-12-12
- **Severity**: High
- **Status**: Fixed & Verified
- **Impacted Area**: `src/domain/ingest/openrouter.ts`, `src/domain/ingest/index.ts`, `src/domain/catalog/legacy.ts`, `src/App.css`, `src/index.css`, `src/components/RadarToolbar.css`, `src/components/RadarToolbar.tsx`, `src/components/LiveWireFeed.css`, `src/data/liveSyncedCatalog.json`

---

## 1. Bug Verification

### Problem Statement
Mobile inspection (`Screenrecording_20261212_083423.mp4`) and catalog snapshot inspection identified two coupled classes of defects:

1. **Mobile UI & Touch Interaction Defects**:
   - **Touch `:hover` sticky flash**: Tapping cards, tiles, and dock navigation items on touch viewports triggers sticky `:hover` lift/highlight states because `:hover` rules are not scoped to hover-capable fine pointers.
   - **Translucent mobile dock overlap & double bottom padding**: The floating `.app-nav` mobile dock sits over scrolling page content with translucent `--bg-glass`, while `.feed-page` and `.detail-page` apply a second `96px` bottom padding inside `@media (max-width: 900px)` on top of `.page-transition`'s bottom padding.
   - **`390px` RadarToolbar overflow/crowding**: The toolbar row containing search, Filters, sort select, view toggle, `Commands ⌘K`, and release count crowds/overflows at `390px` mobile width.
2. **OpenRouter Catalog Pollution & Duplicate Releases**:
   - Floating aliases (`~*` and `*-latest`, including routing-suffixed variants like `~recursive/flint-latest:free`) and non-primary routing-tier endpoints (`:batch`, `:tee`, `:extended`, `:thinking`, `:nitro`, `:floor`) are admitted by `isNoteworthy()` as standalone releases alongside their canonical base models.
   - Canonical releases and their `:free` siblings can both enter the catalog if both are present in the OpenRouter payload.
   - `displayName()` only strips trailing `(free)` and leaves `(batch)`, `(TEE)`, `(thinking)`, and `(extended)` routing suffixes visible in UI headings.

### Reproduction & Evidence
1. **Mobile Recording & CSS Line Inspection**:
   - Observed in `Screenrecording_20261212_083423.mp4` (reported by `Mobile UI Defect Inspector`).
   - `src/App.css#L153-L156` (`.app-nav-item:hover`), `src/App.css#L390-L395` (`.model-tile:hover`), `src/App.css#L1795-L1800` (`.model-intel-card:hover`), `src/App.css#L1873-L1875` (`.model-card-open:hover`) apply hover transforms/backgrounds unconditionally on touch devices.
   - `src/App.css#L79-L88` (`.page-transition` `padding-bottom: calc(96px + env(safe-area-inset-bottom))`) and `src/App.css#L1565-L1570` (`@media (max-width: 900px)` `.feed-page, .detail-page` `padding-bottom: calc(96px + env(safe-area-inset-bottom, 0px))`) duplicate bottom clearance, while `.app-nav` (`src/App.css#L93-L112`, `src/index.css#L19`, `#L81`) renders with translucent `--bg-glass`.
   - `src/components/RadarToolbar.css#L7-L13` & `#L221-L255` and `src/components/RadarToolbar.tsx#L94-L250` render desktop-oriented toolbar controls (including `Commands ⌘K`) without compact `390px` layout rules.
2. **Catalog Snapshot Inspection (`src/data/liveSyncedCatalog.json`)**:
   - Duplicate routing-tier entries alongside canonical models:
     - `openrouter:openai/gpt-6.3-astra:batch` (`"OpenAI: GPT-6.3 Astra (batch)"`, L58-L60) alongside `openrouter:openai/gpt-6.3-astra` (L4)
     - `openrouter:qwen/qwen4-35b-a3b:tee` (`"Qwen: Qwen4 35B A3B (TEE)"`, L292-L294) alongside `openrouter:qwen/qwen4-35b-a3b`
     - `openrouter:amazon/ergo-1.0:tee` (`"Amazon Ergo (TEE)"`, L643-L645) alongside `openrouter:amazon/ergo-1.0`
     - `openrouter:thinkingmachines/inkling-2-mini:tee` (`"Thinking Machines: Inkling 2 Mini (TEE)"`, L1354-L1356) alongside `openrouter:thinkingmachines/inkling-2-mini` (L1300)
     - `openrouter:google/gemini-4-neon:batch` (`"Google: Gemini 4 Neon (batch)"`, L1579-L1581) alongside `openrouter:google/gemini-4-neon`
   - Floating aliases admitted as catalog entries:
     - `openrouter:~recursive/flint-latest:free` (L409) alongside `openrouter:recursive/flint-v1.1:free` (L463)
     - `openrouter:~google/gemini-hydrogen-latest` (L760)
     - `openrouter:~google/gemini-carbon-latest` (L814)
     - `openrouter:~google/gemini-neon-latest` (L868)
     - `openrouter:~moonshotai/kimi-pro-latest` (L922)

- **Expected Behavior**: Touch taps do not leave sticky hover flashes; mobile bottom dock and `390px` toolbar have clean spacing and no overlap/overflow; OpenRouter ingest admits one canonical entry per model without floating aliases or routing-tier duplicates; `displayName()` strips trailing routing tags.
- **Actual Behavior**: Touch interactions stick in `:hover`, mobile pages have double bottom padding and translucent dock overlap, `390px` toolbar crowds/overflows, and `liveSyncedCatalog.json` contains `:batch`, `:tee`, `~*`, and `*-latest` duplicate entries with raw routing suffixes in names.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
1. **CSS / Mobile UI Seam**:
   - Hover styles on interactive cards, tiles, and nav items lack `@media (hover: hover) and (pointer: fine)` guards, so touch browsers emulate `:hover` after a tap.
   - Mobile bottom clearance is applied twice (once on `.page-transition`, again on `.feed-page, .detail-page` inside `@media (max-width: 900px)`), while `.app-nav` uses translucent `--bg-glass` over scrolled content.
   - `RadarToolbar` lays out search, Filters, sort, view switcher, `Commands ⌘K` button, and result count in a wrapping flex row without narrow-viewport adjustments for `390px`.
2. **OpenRouter / Ingest / Catalog Seam**:
   - `isNoteworthy()` in `src/domain/ingest/openrouter.ts#L113-L125` checked only `isFree`, `knownNamespaces`, and `isRecent && (reasoning || isLarge)` without rejecting floating aliases (`~*`, `*-latest`) or non-primary routing variants (`:batch`, `:tee`, `:extended`, `:thinking`, `:nitro`, `:floor`).
   - `ingestOpenRouter()` in `src/domain/ingest/index.ts#L50-L58` deduplicated only by exact `openrouter:<model.id>`, allowing both `author/model` and `author/model:free` (or `:batch`/`:tee`) to enter the catalog and consume `limit` slots.
   - `displayName()` in `src/domain/catalog/legacy.ts#L53` only stripped `/\s*\(\s*free\s*\)$/i`, leaving `(batch)`, `(TEE)`, `(thinking)`, and `(extended)` intact on legacy/cached entries.

### Code Trace
- `file:///src/domain/ingest/openrouter.ts#L113-L125`
- `file:///src/domain/ingest/index.ts#L47-L68`
- `file:///src/domain/catalog/legacy.ts#L51-L70`
- `file:///src/App.css#L79-L112`, `file:///src/App.css#L153-L156`, `file:///src/App.css#L390-L395`, `file:///src/App.css#L1565-L1570`, `file:///src/App.css#L1795-L1800`
- `file:///src/components/RadarToolbar.css#L7-L255` & `file:///src/components/RadarToolbar.tsx#L94-L250`

### Why Safeguards Missed It
- `src/domain/ingest/external.ts#L490-L502` (`stripRoutingSuffixes` and `isFloatingAlias`) existed for external benchmark matching, but was never enforced at catalog admission time in `openrouter.ts` / `index.ts`.
- Unit tests in `openrouter.test.ts` and `index.test.ts` tested normal slugs and `:free` pricing without floating-alias or routing-variant fixtures.

---

## 3. The Fix & Verification

### Solution Architecture
The fix is divided cleanly into two seams:

1. **Seam A — OpenRouter Ingest & Legacy Name Cleanup**:
   - In `src/domain/ingest/openrouter.ts`: added `canonicalModelId()`, `isOpenRouterFloatingAlias()`, and `isNonPrimaryRoutingVariant()`, and updated `isNoteworthy()` to reject floating aliases (`~*`, `*-latest`, including routing-suffixed forms like `recursive/flint-latest:free`) and explicit non-primary routing tiers (`:batch`, `:tee`, `:extended`, `:thinking`, `:nitro`, `:floor`). Legitimate primary `:free` endpoints (e.g., `meta/muse-ember-1.1:free`) remain eligible.
   - In `src/domain/ingest/index.ts`: updated `ingestOpenRouter()` to deduplicate noteworthy models by canonical base slug (`canonicalModelId(model.id).toLowerCase()`) before sorting and applying `limit`, always preferring the canonical non-`:free` endpoint over a `:free` sibling when both are present (regardless of array order or `created` timestamp), while preserving `:free` when no non-`:free` canonical release exists and keeping distinct `-free` slugs separate.
   - In `src/domain/catalog/legacy.ts`: updated `displayName()` to strip trailing routing tags `(free)`, `(batch)`, `(TEE)`, `(thinking)`, and `(extended)` case-insensitively while preserving non-routing parentheticals like `(Preview)`.
2. **Seam B — Mobile UI / CSS & RadarToolbar**:
   - In `src/index.css` and `src/App.css` / `src/components/LiveWireFeed.css` / `src/components/RadarToolbar.css`: added `-webkit-tap-highlight-color: transparent`, `touch-action: manipulation`, and `user-select: none` on touch controls (keeping `user-select: text` on `input, textarea`), and gated `:hover` lift/highlight rules behind `@media (hover: hover) and (pointer: fine)` with crisp `:active` press feedback to eliminate sticky touch hover flashes.
   - In `src/App.css`: removed duplicate mobile bottom padding on `.feed-page, .detail-page` inside `@media (max-width: 900px)` (relying on `.page-transition`) and increased mobile `.app-nav` dock opacity (`rgba(11, 14, 22, 0.94)` dark / `rgba(255, 255, 255, 0.96)` light) for legible separation over scrolled content.
   - In `src/components/RadarToolbar.css` and `src/components/RadarToolbar.tsx`: wrapped search full-width below `600px`, allowed `.sort-control` to flex cleanly (`flex: 1 1 0; min-width: 0`), enforced `16px` input/select sizing on mobile (`max-width: 900px`) to prevent iOS zoom, and hid `.radar-palette-kbd` / `.kbd-hint` on `@media (hover: none), (max-width: 600px)`.
3. **Seam C — Snapshot & Live Supabase Sync**:
   - Regenerated `src/data/liveSyncedCatalog.json` from live OpenRouter `/api/v1/models` (466 endpoints) and `public.external_benchmarks` (152 rows), yielding 30 canonical deduplicated entries (11 with measured benchmarks) and 0 floating-alias or routing-tier duplicates.
   - Refreshed `public.models` on Supabase (`gyaebxrxympwqnbqbqhu`) by replacing `synced-%` rows while leaving all 25 curated models untouched (55 total models, 30 synced, 0 junk variants, 25 benchmarked models).

### Modified Files & Key Changes
**OpenRouter / Ingest / Catalog Seam (completed):**
- [openrouter.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/openrouter.ts): Reject floating aliases (`~*`, `*-latest`) and non-primary routing variants (`:batch`, `:tee`, `:extended`, `:thinking`, `:nitro`, `:floor`) in `isNoteworthy()`.
- [index.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/index.ts): Deduplicate noteworthy OpenRouter models by canonical base slug prior to `limit`, preferring non-`:free` over `:free` siblings.
- [legacy.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/catalog/legacy.ts): Strip trailing `(free)`, `(batch)`, `(TEE)`, `(thinking)`, `(extended)` tags in `displayName()`.
- [openrouter.test.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/__tests__/openrouter.test.ts): Added unit tests for floating aliases, non-primary routing tiers, and legitimate `:free` endpoints.
- [index.test.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/__tests__/index.test.ts): Added unit tests for floating-alias/routing-tier exclusion, canonical vs `:free` deduplication, solo `:free` retention, and distinct `-free` slug preservation.
- [legacy.test.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/catalog/__tests__/legacy.test.ts): Added unit tests for `displayName()` routing-tag cleanup and non-routing parenthetical preservation.

**CSS / UI Seam & Snapshot Refresh:**
- [App.css](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/App.css): Gated `:hover` rules behind `@media (hover: hover) and (pointer: fine)`, removed duplicate mobile bottom padding on `.feed-page, .detail-page`, and hardened mobile `.app-nav` dock opacity/contrast.
- [index.css](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/index.css): Added `touch-action: manipulation`, `-webkit-tap-highlight-color: transparent`, and text-selection guards on interactive controls while keeping inputs selectable.
- [RadarToolbar.css](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/components/RadarToolbar.css) & [RadarToolbar.tsx](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/components/RadarToolbar.tsx): Added `@media (hover: hover) and (pointer: fine)` guards, `600px`/`900px` mobile toolbar wrapping and `16px` control sizing, and `.kbd-hint` hiding on touch/narrow viewports.
- [LiveWireFeed.css](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/components/LiveWireFeed.css): Scoped `.model-card:hover` and `.action-btn-sm:hover` to `@media (hover: hover) and (pointer: fine)` with `:active` states and touch tap-highlight suppression.
- [liveSyncedCatalog.json](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/data/liveSyncedCatalog.json): Regenerated offline catalog snapshot (30 deduplicated entries, 11 with measured benchmarks, 0 junk variants).
- `tests/e2e/visual.spec.ts-snapshots/*-win32.png`: Refreshed the 6 affected desktop/mobile grid & table baseline screenshots via Playwright `--update-snapshots`.

### Self-Healing & Migration
- **Legacy Cached Names**: `displayName()` cleans trailing `(batch)`, `(TEE)`, `(free)`, `(thinking)`, and `(extended)` tags at render time even when older entries remain in `localStorage` or `liveSyncedCatalog.json`.
- **Snapshot & Live Sync**: Future `runDailySync` and `scripts/autoUpdate.ts` / `buildSnapshot` runs pass through `ingestOpenRouter()`, preventing `:batch`, `:tee`, `:extended`, `:thinking`, `:nitro`, `:floor`, `~*`, `*-latest`, and duplicate `:free` siblings from re-entering. (Coordinator regenerates `src/data/liveSyncedCatalog.json` / verifies E2E snapshots after merging both seams.)

### Verification Results
All checks below were executed after the final formatting and snapshot updates:

- [x] **Unit & Integration Tests (`npm.cmd run test`)**: 26 test files passed, 288/288 tests passed (`vitest run`).
- [x] **Typecheck (`npm.cmd run typecheck`)**: `tsc -b` passed with 0 errors.
- [x] **Linter (`npm.cmd run lint`)**: `oxlint` passed with 0 warnings and 0 errors across 99 files.
- [x] **Production Build (`npm.cmd run build`)**: `tsc -b && vite build` succeeded (`dist/assets/index-DZMkzqsI.js` 543.59 kB / 148.69 kB gzip).
- [x] **Bundle Budget (`npm.cmd run bundle:budget`)**: Initial payload 152.7 kB gzipped (within 200 kB budget).
- [x] **Playwright Visual Snapshot Update (`npx.cmd --no-install playwright test tests/e2e/visual.spec.ts --update-snapshots`)**: 16/16 visual specs passed and updated the 6 affected `-win32.png` grid/table snapshots.
- [x] **Full E2E Suite (`npm.cmd run e2e`)**: 88/88 tests passed across desktop and mobile (`390px`) viewports.
- [x] **Live Supabase `public.models` Verification**: `total_models = 55`, `synced_models = 30`, `junk_variants = 0`, `benchmarked_models = 25`.
