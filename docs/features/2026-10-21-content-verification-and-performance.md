# Feature Specification: Verification, Performance and Documentation

- **Date**: 2026-10-21
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Data | Frontend | Docs

---

## 1. Problem Statement

### User Need & Context

Three things were still untrue about the application.

**The catalogue's numbers had never been checked.** The curated layer carried
benchmark scores, prices, context windows and release dates for twenty-five
releases, written by hand. Nobody had compared them with the sources the
vendors actually publish. The plan for this work locked the decision early
(D3): the curated claims are re-verified and cited; the ones that cannot be
verified become a dash.

**The bundle was one piece.** Everything the application ships — the React
runtime, the Supabase client, the catalogue data, the hundred-and-forty-six
articles, every page — arrived in a single 812 kB file (225 kB gzipped). A
reader who only wanted the radar paid for the article library.

**The documentation described a template, not this application.** `README.md`
was still the Vite starter's text. There was no glossary, and the decisions
that shaped the application were recorded nowhere.

### User Stories & Acceptance Criteria
- [x] As a reader, every number in the catalogue is either published by somebody or shown as a dash.
- [x] As a reader, a release that was never released is not in the catalogue.
- [x] As a reader, the prose next to a number does not quote a number that was wrong.
- [x] As a reader, the application appears without downloading the article library.
- [x] As a reader, the feed ends rather than repeating itself forever.
- [x] As a maintainer, the initial payload has a budget, and the check runs in CI.
- [x] As a maintainer, the vocabulary and the decisions are written down.
- [x] Edge cases handled: a benchmark variant nobody labels, a price nobody publishes, a release with no first-party source at all.

### Non-goals
- Writing new editorial entries for the releases that were removed. The catalogue is smaller and true; filling the gaps with prose would be new writing, not verification.
- Re-checking the *articles*. Their bylines are honest now; their claims about the subject matter are not part of this step.

---

## 2. The Best Approach

### Evaluated Alternatives

**For the catalogue**

1. **Option A: Check the numbers and leave the prose.** Rejected — the prose quoted the same wrong figures ("88.6% on SWE-bench Verified", "400+ tok/s", "Arena Elo ~1465"). A corrected number beside an uncorrected sentence is worse than either alone.
2. **Option B: Check everything and rewrite the whole catalogue.** Rejected — 25 releases of editorial prose is a writing project, not a verification project.
3. **Option C (Selected): Verify the fields mechanically, correct the prose that carries a number, and delete the releases that do not exist.** The fields come from a machine-readable corrections block in the research note, so they are applied by a script and can be re-derived. The prose is corrected sentence by sentence, and where a claim cannot be supported it is dropped rather than softened.

**For the bundle**

1. **Option A: Split the routes and leave the data alone.** Rejected — the article library is the largest single thing in the application; splitting the pages but keeping the library in the entry chunk would save nothing.
2. **Option B: A budget on the whole bundle.** Rejected — the total is not what the reader waits for.
3. **Option C (Selected): A budget on the initial payload** — the entry chunk and everything it pulls in statically — with everything else fetched on demand.

### Design & Architecture

- `docs/research/2026-10-21-benchmark-verification.md` — the verification record: 318 claims across 25 releases, each with the source, the date and the verdict, plus a machine-readable corrections block.
- `scripts/applyCatalogueCorrections.mjs` — applies that block to the three curated data files, and carries the prose corrections with it.
- `src/domain/feed/curriculum.ts` — the article library is fetched when the feed opens, and kept from then on.
- `src/domain/feed/liveWire.ts`, `src/domain/feed/provenance.ts` — unchanged in this step; they were written for it.
- `src/types/model.ts` — a price may now be `null` ("not published"), and a benchmark carries the **variant** it came from.
- `src/domain/compare/rows.ts` — two SWE-bench rows, Verified and Pro, because they are different benchmarks.
- `scripts/checkBundleBudget.mjs` — reads the build manifest, walks the entry's static imports, and fails over 200 kB gzipped.
- `GLOSSARY.md`, `docs/adr/**` — the vocabulary and the decisions.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1: Verify every claim in the curated catalogue against primary sources
- [x] Milestone 2: Apply the corrections — fields, prose, and the removal of releases that never existed
- [x] Milestone 3: Let the data model express "not published" and "which variant"
- [x] Milestone 4: Split the bundle and set the budget
- [x] Milestone 5: Stop the feed repeating itself
- [x] Milestone 6: The glossary, the decisions, and the README

### What the verification found

| | |
|---|---|
| Claims checked | 318, across 25 releases |
| Verified | 22 (7%) |
| Corrected | 102 (32%) |
| Unverifiable | 194 (61%) |
| Releases removed | 7 — never released under the names the catalogue gave them |

The four columns nobody publishes for these models — Chatbot Arena Elo,
HumanEval, MMLU-Pro and output speed — account for most of the unverifiable
claims. Arena could not be read from this environment at all (it is behind a
challenge), and no vendor states an overall Arena Elo for any of these
releases.

The largest single correction was the SWE-bench column, which mixed variants:
no 2026 release in the catalogue appears on the official SWE-bench Verified
leaderboard, and the catalogue's figure for GPT-5.6 Sol (88.6) is exactly
Claude Opus 4.8's SWE-bench *Verified* score in Anthropic's own table. The
vendors publish SWE-bench **Pro**, and the comparison now has a row for each.

Prices were wrong on nearly every 2026 row — Claude Fable 5 was listed at
$3/$15 and is $10/$50 — and the free-access flags were mostly wrong: GPT-5.6
Sol and Luna are not free (the Free and Go tiers get Terra).

### Modified / Created Files
- `docs/research/2026-10-21-benchmark-verification.md` *(new)*: the verification record.
- `scripts/applyCatalogueCorrections.mjs` *(new)*: applies the corrections.
- `scripts/checkBundleBudget.mjs` *(new)*: the budget check.
- `src/data/modelsData.ts`, `src/data/extraModelsData.ts`, `src/data/priorModelsData.ts`: 18 releases corrected, 7 removed.
- `src/types/model.ts`, `src/utils/formatters.ts`, `src/components/ModelsPage.tsx`, `src/components/ComparePage.tsx`, `src/components/ModelDetailPage.tsx`, `src/domain/compare/rows.ts`, `src/domain/catalog/filter.ts`, `src/services/storage.ts`: unknown prices, benchmark variants, and tiles that no longer crown a leader with a zero.
- `src/App.tsx`, `src/components/KnowledgeFeed.tsx`, `src/components/KnowledgeFeed.css`, `src/domain/feed/curriculum.ts`, `src/index.css`, `src/components/ModelsPage.tsx`, `src/components/SettingsPage.tsx`: the bundle split, the bounded feed, and two accessibility fixes.
- `GLOSSARY.md` *(new)*, `docs/adr/README.md` *(new)*, `docs/adr/0001`–`0006` *(new)*, `README.md` *(rewritten)*.
- `tests/e2e/a11y.spec.ts`, `tests/e2e/fixtures.ts`, `tests/e2e/visual.spec.ts`: the accessibility scan now sets the theme before the page loads, and the clock is pinned.

### Verification & Testing
- [x] Unit tests — 171 passed
- [x] End-to-end — 86 passed
- [x] Typecheck, lint and production build pass
- [x] The bundle budget check passes — 150 kB gzipped initial payload, against a 200 kB budget
- [x] The radar, the showdown and the feed were reviewed by hand

### Three defects found while doing this

1. **A scrollable code block could not be scrolled with the keyboard.** The
   feed's code samples scroll sideways and had no tab stop, so a reader who
   cannot drag a scrollbar could not see the end of the line.
2. **The staggered entrance left articles invisible.** The reduced-motion
   rule shortened the animation's duration but not its delay, so an article
   with a 180 ms delay stayed at zero opacity for 180 ms. A reader who asked
   for less motion got content that appeared late.
3. **The headline tiles crowned a leader with a zero.** With every Arena
   score cleared, the tile read "PEAK ARENA ELO 0 — Human Preference
   Leader". It now reads "—" and says that no Arena score is published.

### Follow-ups
- The seven removed releases have real counterparts (Claude Sonnet 5.5, Gemini 4 Argon, Claude Mythos Preview). Writing them up as curated entries is new editorial work, and it is the obvious next thing to do.
- The articles have honest bylines now, but their claims about their subjects have not been checked.
- [ADR 0006](docs/adr/0006-who-writes-the-catalogue.md) is open: whether the browser should keep writing the catalogue.
