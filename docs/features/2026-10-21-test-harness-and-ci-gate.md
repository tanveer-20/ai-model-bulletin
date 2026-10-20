# Feature Specification: Test Harness, Accessibility Gate & CI Enforcement

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Frontend | Tooling | Pipeline

---

## 1. Problem Statement

### User Need & Context
The project had **no automated safety net of any kind**. There was no test script, no test runner, no e2e coverage, and CI only ran the nightly catalog sync — it never built, linted, or type-checked anything, so a broken build could sit on `main` indefinitely.

Three concrete risks were identified during the 2026-10-21 codebase walkthrough and rendered visual audit:

1. **Silent regressions in catalog composition.** `src/App.tsx` merged four catalog sources (custom, Supabase, bundled, synced) with a rule that dropped the entire bundled catalog as soon as the Supabase query returned *any* row. Nothing pinned this behaviour, so it could be changed unknowingly in either direction.
2. **The `scripts/` directory was never type-checked.** `tsconfig.node.json` included only `vite.config.ts`, so `scripts/autoUpdate.ts` and `scripts/uploadModels.ts` were compiled by `tsx` at runtime with no static checking at all.
3. **Accessibility debt was invisible.** The rendered audit found 5 critical and 4 serious axe violations (icon-only buttons with no accessible name, an unlabelled `<select>`, an unlabelled checkbox, 41 nested-interactive card nodes). None of it was measurable, so it could only ever grow.

### User Stories & Acceptance Criteria
- [x] As a maintainer, I can run `npm run test` and get fast feedback on the domain logic.
- [x] As a maintainer, I can run `npm run e2e` and get smoke coverage of every primary route at desktop **and** mobile viewports.
- [x] As a maintainer, I get an accessibility gate that **blocks new violations** while allowing the already-tracked ones, with a documented cap so regressions are still caught.
- [x] As a maintainer, I get a CI workflow that runs typecheck, lint, unit tests, e2e and build on every push and pull request.
- [x] As a maintainer, `scripts/` is type-checked by `npm run typecheck`.
- [x] As a maintainer, a commit is blocked if typecheck, unit tests or lint fail.
- [x] Edge cases handled: the app is exercised **offline** (Supabase, OpenRouter, HN and Hugging Face are blocked in the e2e harness) so the suite never depends on a third party being up; visual snapshots are platform-scoped and therefore excluded from CI.

### Non-goals
- Not fixing the defects the harness exposes. This record *pins* them; they are fixed in Step 2 (data truth) and Step 3 (design system) of the modernization plan.
- Not adopting a full formatting standard repo-wide (see *Deviations*).
- Not adding unit tests to React components yet — there were no component tests to characterise, and component seams are settled in Step 3.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Playwright only (no unit layer).** Rejected — the logic that actually breaks (price normalisation, catalog precedence, import validation, sync diffing) is pure and testable in milliseconds; e2e alone would make those checks slow and brittle.
2. **Option B: Vitest only (no browser layer).** Rejected — the majority of the defects found in the audit are *interaction and layout* defects (compare grid clipped on mobile, dock overlapping content, icon buttons with no name). Unit tests cannot see them.
3. **Option C (Selected): Vitest for logic + Playwright for interaction + axe for accessibility + CI to enforce all of it.** The three layers cover the three ways this app breaks, and each layer pins behaviour that the next layer cannot.

### Design & Architecture
- **Seams under test** (agreed before writing any test, per the TDD skill):
  | Seam | Catches | Misses |
  |---|---|---|
  | `composeCatalog()` — catalog composition | precedence bugs, catalog collapse | rendering |
  | `formatTokenPrice` / `normalizeTokenPrice` / `cleanPriceNumber` | float artefacts, pricing regressions | layout |
  | `loadUserData` / `saveUserData` / `import` / `export` | data loss, corrupt payloads, legacy cache migration | sync |
  | `runDailySync()` | duplicate reporting, cache corruption, upstream failure | visual |
  | Route-level e2e | broken navigation, crashes, console errors | pixel layout |
  | axe (WCAG 2.1 A/AA) | new accessibility debt | design quality |
- **Extraction, not rewriting.** The catalog merge was extracted from `App.tsx` into `src/domain/catalog/compose.ts` *without changing behaviour*, so the precedence rules became a testable seam instead of an untestable inline `useMemo`.
- **Characterisation over correction.** The two known-defect tests assert today's behaviour and are named `KNOWN DEFECT: …` so the fix in Step 2 is a visible, reviewed diff rather than a silent change.
- **Accessibility gate shape.** Known violations are baselined with a **node cap** rather than switched off: `nested-interactive` (cap 50) and `color-contrast` (cap 300). Any *new* rule, or growth beyond the cap, fails the build. Fixing a baseline rule removes its entry in the same commit.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: Toolchain — vitest, jsdom, Playwright, axe, tsx, husky, lint-staged, prettier, @types/ws installed
- [x] Milestone 2: Unit layer — 4 test files, 38 assertions across pricing, storage, sync diffing and catalog composition
- [x] Milestone 3: Browser layer — smoke, accessibility and visual specs, with third-party origins blocked for determinism
- [x] Milestone 4: CI — `ci.yml` (typecheck → lint → test → build, plus an e2e job) and a hardened `auto-update.yml`
- [x] Milestone 5: Pre-commit — husky hook running lint-staged, typecheck and unit tests
- [x] Milestone 6: Accessibility remediation — 5 critical violations fixed at source, not baselined

### Modified / Created Files
- `vitest.config.ts` *(new)*: node environment by default, per-file `jsdom` opt-in via docblock.
- `playwright.config.ts` *(new)*: desktop (1440×900) and mobile (Pixel 7) projects, dev-server webServer, UTC/en-US for determinism.
- `tests/e2e/fixtures.ts` *(new)*: shared fixture that captures console errors and blocks OpenRouter, HN, Hugging Face, Supabase and Google Fonts.
- `tests/e2e/smoke.spec.ts` *(new)*: 5 tests — guest entry, every primary route, model dossier, showdown preset, offline resilience.
- `tests/e2e/a11y.spec.ts` *(new)*: axe scan per route with the documented baseline.
- `tests/e2e/visual.spec.ts` *(new)*: per-route visual snapshots, skipped in CI (platform-specific baselines).
- `src/domain/catalog/compose.ts` *(new)*: catalog composition seam, extracted behaviour-preservingly from `App.tsx`.
- `src/domain/catalog/__tests__/compose.test.ts` *(new)*: 7 tests, one of them pinning the bundled-catalog collapse defect.
- `src/utils/__tests__/formatters.test.ts` *(new)*: 14 tests pinning the price maths.
- `src/services/__tests__/storage.test.ts` *(new)*: 11 tests covering load/save/export/import and legacy key purging.
- `src/services/__tests__/dailySync.test.ts` *(new)*: 6 tests including two that pin the "reports cached models as new" defect and the "bundled snapshot served as live-synced" defect.
- `src/App.tsx`: `useMemo` replaced by `composeCatalog(...)` — behaviour identical.
- `src/components/BottomNav.tsx`: removed the `aria-label` that collided with the visible label; comparison badge marked `aria-hidden`.
- `src/components/SettingsPage.tsx`: accessible names for the theme toggle, the auto-sync checkbox and the sync-cadence select.
- `src/components/KnowledgeFeed.tsx`: accessible name for the icon-only share button.
- `tsconfig.scripts.json` *(new)* + `tsconfig.json`: `scripts/` is now type-checked.
- `scripts/autoUpdate.ts`: typed the OpenRouter response — the first error the new typecheck surfaced.
- `scripts/uploadModels.ts`: removed the unused `ws` realtime transport (the script only upserts), which also removed the `ws` / `@types/ws` type incompatibility.
- `.github/workflows/ci.yml` *(new)*, `.github/workflows/auto-update.yml` (hardened), `.husky/pre-commit`, `.lintstagedrc`, `.prettierrc`, `.prettierignore`, `.gitignore`.

### Verification & Testing
- [x] Unit / integration logic validated — `npm run test`: **38 passed**
- [x] End-to-end validated — `npm run e2e`: **34 passed** (17 tests × desktop + mobile)
- [x] Accessibility gate validated — axe reports **no new violations** on any route; 5 critical violations fixed at source
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`) — 0 errors, 2 pre-existing `exhaustive-deps` warnings
- [x] Typecheck passes (`npm run typecheck`) — app, tooling and scripts
- [x] UX and responsive layout validated — smoke suite runs at 1440×900 and 390×844

### Defects now pinned by tests (fixed in Step 2 of the modernization plan)
| Defect | Pinned by | Severity |
|---|---|---|
| Bundled catalog dropped whenever Supabase returns any row | `compose.test.ts` → *KNOWN DEFECT* | High |
| Cached models re-reported as new on every sync | `dailySync.test.ts` → *KNOWN DEFECT* | Medium |
| Bundled snapshot presented to the user as live-synced models | `dailySync.test.ts` → *KNOWN DEFECT* | High (trust) |

### Accessibility baseline carried into Step 3
| Rule | Nodes | Why it is baselined rather than fixed now |
|---|---|---|
| `nested-interactive` | 41 | Model cards are `div[role=button]` wrappers containing real buttons. Fixing it means restructuring the card into a non-interactive container with a primary action button — Step 3 work. |
| `color-contrast` | 262 | `--text-muted` is 3.4:1 on dark and 2.5:1 on light. Step 3 raises the token to AA and removes this entry. |

### Deviations from the `setup-pre-commit` skill
The skill prescribes `prettier --write` in `lint-staged`. This repository has never been Prettier-formatted (it uses oxlint, and its components carry 618 inline styles), so enabling Prettier on staged files would have reformatted whole files in this commit and buried the review. The hook therefore runs **`oxlint --fix`** — the repository's own standard — and a Prettier config is provided for deliberate, whole-repo formatting during Step 3 instead. The skill's `typecheck` and `test` steps are included as written.

### Follow-ups
- `npm audit fix` was applied in this change: `source-map-js` 1.2.1 → 1.2.2 (GHSA-68fv-2mgg-jv7q, event-loop DoS). The tree now audits clean at 0 vulnerabilities.
- `ui_fixes/fix_predecessors.cjs` is a one-off maintenance script with no callers; scheduled for removal in Step 3.
- `scripts/autoUpdate.ts` still carries a duplicated copy of the ingestion rules; Step 2 collapses browser, script and CI onto one shared implementation.
- **Navigation does not reset the scroll position.** Opening a model dossier from a scrolled grid keeps the previous offset, so the user lands mid-page. Surfaced by the visual suite; fixed with routing and scroll restoration in Step 3.
- The rendered audit that motivated this work is archived at `ui_fixes/audit-2026-10-21/` for review:
  | File | Shows |
  |---|---|
  | `01-models-grid-desktop.png` | The radar: four stacked control bands, the context cell rendering `1` for 1M-token models, the clipped creator-chip row |
  | `02-models-table-desktop.png` | Seven consecutive rows with identical synthetic benchmarks (74.5% / 1410 / 85 t/s) |
  | `03-compare-showdown-desktop.png` | The comparison as three parallel cards, speed bars clamped at the same width, the architecture label colliding with its value |
  | `04-compare-showdown-mobile.png` | The comparison grid clipped on a 390px viewport — the inline `gridTemplateColumns` overriding the media query |
  | `05-feed-desktop.png` | ~150-character line measure and articles bylined to real companies |
  | `06-live-wire-desktop.png` | Live OpenRouter data (468 models) beside hardcoded fallback stories with fabricated vote counts |
  | `07-models-light-desktop.png` | Light theme: flat white cards, no elevation |
  | `08-login-desktop.png` | The guest entry screen, which is the strongest surface in the app |
