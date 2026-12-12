# Feature Specification: Automated CI Benchmark Ingestion (`ci-benchmark-ingestion`)

- **Date**: 2026-12-12
- **Author**: Pair-Programming Session
- **Status**: Implemented & Verified
- **Scope**: Pipeline | Domain | Data Sync | Frontend

---

## 1. Problem Statement

### User Need & Context
FrontierRadar's tracked releases currently lack authentic automated benchmark scores:
1. `supabase-external-benchmarks.sql` seeds 245 synthetic/unverified rows (including floating aliases and fabricated scores), violating [ADR 0002](../adr/0002-unpublished-numbers-are-unknown.md).
2. `src/domain/ingest/benchmarks.ts` stamps every row in `external_benchmarks` with static constants (`source: 'external-benchmarks'`, `observedAt: now.toISOString()`, hardcoded labels), discarding actual first-party publisher, observation date, log URL, and effort-tier metadata.
3. `scripts/autoUpdate.ts` refreshes `src/data/liveSyncedCatalog.json` on the GitHub Actions runner, but `.github/workflows/auto-update.yml` never commits or pushes the updated snapshot back to `main`, leaving Vercel deployments and offline readers on stale data.
4. `src/App.tsx` launches `runDailySync()` unconditionally on mount, interval, and `visibilitychange`, diverging from the CI-published catalogue even when Supabase `models` already returns authoritative rows ([ADR 0006](../adr/0006-who-writes-the-catalogue.md)).

### User Stories & Acceptance Criteria
- [x] As a reader, tracked releases carry published figures from Tier 1 zero-secret sources (`Epoch AI`, `LMArena`, `SWE-bench` GitHub Verified) and optional `OpenRouter /endpoints` throughput when `OPENROUTER_API_KEY` is configured.
- [x] As a reader, unpublished benchmarks (including `math500`, `mmluPro`, `humanEval` for 2026 models without an active feed, and ambiguous multi-effort-tier rows) remain `unknown` (`null` / `—`) rather than guessed.
- [x] As a reader, every shown figure carries per-metric provenance (`source`, `sourceId`, `observedAt`, `method`, and effort-tier-aware `label` such as `"GPQA Diamond (high)"` or `"SWE-bench Verified (high)"`).
- [x] As a reader, Showdown keeps `"SWE-bench Verified..."` and `"SWE-bench Pro..."` in separate rows even when an effort tier appears in the label.
- [x] As a reader, when Supabase `models` returns rows, the browser consumes that shared catalogue read-only without overwriting it via `runDailySync()`; offline/unconfigured environments still fall back cleanly to `liveSyncedCatalog.json` and local read-only sync.
- [x] Edge cases handled: floating aliases (`~*-latest`) excluded, routing suffixes (`:free`, `:extended`, `:thinking`, `:batch`, `:tee`) normalized without losing `canonical_slug` / `hugging_face_id`, SWE-bench Verified tie-breaking (newer observation date wins; Epoch AI breaks ties), missing `OPENROUTER_API_KEY` skipped gracefully.

### Non-Goals
- Artificial Analysis API ingestion (deferred until redistribution terms for committing bulk outputs to a public repo are cleared).
- Backfilling `math500`, `mmluPro`, or `humanEval` from incompatible or frozen feeds (LiveBench, MATH Level 5, archived HF Open LLM Leaderboard v2).
- Automated scraping of Scale AI's Next.js RSC `SWE-bench Pro` leaderboard.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: Keep browser-side benchmark enrichment + keep synthetic SQL seeds**. Rejected — violates ADR 0002 (fabricated numbers) and ADR 0006 (dual-writer divergence), and hits CORS/Cloudflare issues from browser clients.
2. **Option B (Selected): Single-writer CI pipeline + pure 4-step domain matcher + per-metric provenance + browser read-only default**. Centralizes fetching/matching in GitHub Actions CI (`scripts/syncBenchmarks.ts` -> `scripts/autoUpdate.ts` -> commit `src/data/liveSyncedCatalog.json`), keeps matching/precedence pure and thoroughly unit-tested in `src/domain/ingest/`, and keeps browser fallback read-only.

### Design & Architecture
- **Data Models / Types**:
  - `src/domain/types.ts`: Expand `SourceId` with `'epoch-ai' | 'lmarena' | 'swe-bench'`.
  - `src/domain/ingest/openrouter.ts`: Add optional `canonical_slug`, `hugging_face_id`, and `links` to `OpenRouterModel`.
  - `src/domain/ingest/benchmarks.ts`: Add `ExternalBenchmarkProvenance` and optional `provenance` / `updated_at` fields on `ExternalBenchmarkRow`; update `observationsFromRow()` to honor per-metric provenance while remaining backward-compatible.
  - `supabase-external-benchmarks.sql`: Purge synthetic seed rows; add `provenance jsonb NOT NULL DEFAULT '{}'::jsonb` and `updated_at timestamptz NOT NULL DEFAULT now()`; preserve RLS (`anon` read-only, `service_role` write).
- **Domain Matching Seam (`src/domain/ingest/external.ts`)**:
  - Pure parsers for Epoch AI (`gpqa_diamond.csv`, `swe_bench_verified.csv`, `model_metadata.csv`), LMArena (`lmarena-ai/leaderboard-dataset` `text_style_control`, `category === 'overall'`), SWE-bench GitHub (`leaderboards.json` `Verified`), and optional OpenRouter `/endpoints` (`throughput_last_30m.p50`).
  - Deterministic 4-step matcher (`~*-latest` exclusion -> routing suffix stripping + `canonical_slug`/`hugging_face_id` signals -> exact structural join + curated alias map -> ambiguous effort-tier suppression & logging).
  - SWE-bench Verified precedence combiner (newer `observedAt` wins; Epoch AI breaks ties).
- **CI Pipeline Seam (`scripts/syncBenchmarks.ts`, `scripts/autoUpdate.ts`, `.github/workflows/auto-update.yml`)**:
  - `scripts/syncBenchmarks.ts` fetches feeds (supporting `--dry-run` and local sample fixtures), runs domain matching, logs unmatched/ambiguous diagnostics, and upserts `external_benchmarks`.
  - `scripts/autoUpdate.ts` strips UI-only fields (`stableId`, `origin`, `isUserAdded`) in `toDatabaseRow()` so upserts match the live `public.models` schema cleanly.
  - `.github/workflows/auto-update.yml` removes unused `OPENAI_API_KEY`, adds optional `OPENROUTER_API_KEY`, runs `syncBenchmarks.ts` before `autoUpdate.ts`, and commits/pushes `src/data/liveSyncedCatalog.json` back to `main` (without `[skip ci]`, safe from loops since triggers are `schedule` and `workflow_dispatch`).
- **Browser Read/Fallback Seam (`src/App.tsx`, `src/services/dailySync.ts`)**:
  - Fetch Supabase `models` first on mount; skip automatic `runDailySync()` when Supabase returns rows, keeping `runDailySync()` and `liveSyncedCatalog.json` strictly for offline/unconfigured fallback.
- **UI & Showdown Compatibility (`src/domain/catalog/legacy.ts`, `src/domain/compare/rows.ts`)**:
  - Map `'epoch-ai'`, `'lmarena'`, and `'swe-bench'` in `MEASUREMENT_SOURCES`.
  - Match `"SWE-bench Verified..."` / `"SWE-bench Pro..."` via prefix in `rows.ts` so effort-tiered labels (`"SWE-bench Verified (high)"`) appear in the Verified row.

---

## 3. Implementation & Validation

### Tasks & Milestones
- [x] Milestone 1 (`.scratch/ci-benchmark-ingestion/issues/01-domain-benchmark-matching-and-provenance.md`): Pure parsers, 4-step matcher, SWE-bench precedence, per-metric provenance, and Showdown variant prefix fix.
- [x] Milestone 2 (`.scratch/ci-benchmark-ingestion/issues/02-ci-ingestion-scripts-workflow-and-sql.md`): Clean SQL migration, `scripts/syncBenchmarks.ts`, `scripts/autoUpdate.ts` alignment, and `.github/workflows/auto-update.yml` commit/push pipeline.
- [x] Milestone 3 (`.scratch/ci-benchmark-ingestion/issues/03-browser-read-fallback-and-provenance-wiring.md`): Read-only Supabase gating in `src/App.tsx` and `src/services/dailySync.ts` with offline fallback tests.

### Planned / Affected Files
- [AGENTS.md](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/AGENTS.md) & `docs/agents/` (`issue-tracker.md`, `triage-labels.md`, `domain.md`)
- [GLOSSARY.md](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/GLOSSARY.md) (`Effort tier`)
- [docs/adr/0006-who-writes-the-catalogue.md](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/docs/adr/0006-who-writes-the-catalogue.md) & [docs/adr/README.md](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/docs/adr/README.md)
- [src/domain/types.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/types.ts)
- [src/domain/ingest/openrouter.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/openrouter.ts)
- [src/domain/ingest/benchmarks.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/benchmarks.ts)
- [src/domain/ingest/external.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/external.ts) *(new)* & [src/domain/ingest/externalAliases.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/ingest/externalAliases.ts) *(new)*
- [src/domain/catalog/legacy.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/catalog/legacy.ts)
- [src/domain/compare/rows.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/domain/compare/rows.ts)
- [scripts/syncBenchmarks.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/scripts/syncBenchmarks.ts) *(new)* & [scripts/benchmarkSummary.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/scripts/benchmarkSummary.ts) *(new)*
- [scripts/autoUpdate.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/scripts/autoUpdate.ts)
- [scripts/localAutoSync.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/scripts/localAutoSync.ts)
- [.github/workflows/auto-update.yml](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/.github/workflows/auto-update.yml)
- [supabase-external-benchmarks.sql](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/supabase-external-benchmarks.sql)
- [src/services/dailySync.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/services/dailySync.ts)
- [src/App.tsx](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/src/App.tsx)
- [package.json](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/package.json) & [vitest.config.ts](file:///c:/Users/Admin/Desktop/Projects/ai-model-bulletin/vitest.config.ts)
- Test suites: `src/domain/ingest/__tests__/benchmarks.test.ts`, `src/domain/ingest/__tests__/external.test.ts`, `src/domain/catalog/__tests__/legacy.test.ts`, `src/domain/compare/__tests__/rows.test.ts`, `src/services/__tests__/dailySync.test.ts`, `src/__tests__/App.sync.test.tsx`, `scripts/__tests__/syncBenchmarks.test.ts`, `scripts/__tests__/benchmarkSummary.test.ts`

### Verification & Testing
- [x] Unit tests (`npm.cmd run test`) pass across all 3 seams (`src/` + `scripts/`)
- [x] Typecheck (`npm.cmd run typecheck`) passes
- [x] Production build (`npm.cmd run build`) and bundle budget (`npm.cmd run bundle:budget`) pass
- [x] Linter (`npm.cmd run lint`) passes
- [x] Playwright end-to-end tests (`npm.cmd run e2e`) pass
- [x] `npx.cmd --no-install tsx scripts/syncBenchmarks.ts --dry-run` verifies live Tier 1 ingestion matching cleanly
