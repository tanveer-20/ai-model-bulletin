# Bug Record: Verified Benchmark Scores Hidden on Initial Radar View

- **Date**: 2026-12-12
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: `src/domain/catalog/columns.ts`, `src/domain/catalog/filter.ts`, `src/components/ModelsPage.tsx`, `src/domain/catalog/__tests__/*`

---

## 1. Bug Verification

### Problem Statement
Opening the Radar (`ModelsPage`) shows `SWE-BENCH` as `—` for 35 of the 36 initial rows (only row 36, `Grok 4.5`, has a value), hides `GPQA Diamond` completely despite 6 primary-source verified readings in the curated catalogue, and hides the remaining 6 scored curated releases below the initial 36-row batch.

### Reproduction & Evidence
- `src/domain/catalog/columns.ts` `BENCHMARK_COLUMNS` includes only `sweBench`, `chatbotArenaElo` (0/48), and `tokensPerSecond` (1/48), omitting `gpqaDiamond` (6/48 primary-source verified).
- `src/components/ModelsPage.tsx` `displayLimit` starts at `36` while `DEFAULT_FILTER.sort` is `'latest'`, pushing rows 37–48 (6 of the 7 scored curated models: `gpt-5-6-sol`, `gpt-5-6-terra`, `gpt-5-6-luna`, `claude-fable-5`, `gpt-5-5-terra`, `deepseek-r1`) behind `"Load Next Batch"`.
- `src/domain/catalog/filter.ts` offers no `'measured'` (`Has benchmarks`) category filter and no `'gpqaDiamond'` sort option.

- **Expected Behavior**: Every verified benchmark column with ≥3 published readings (`SWE-bench` and `GPQA Diamond`) appears in the Radar table; all 7 verified benchmarked releases in the 48-release catalogue are visible without being cut off past row 36; and readers can filter to `Has benchmarks` or sort by `GPQA Diamond`. Unpublished cells continue to show `—` per ADR 0002.
- **Actual Behavior**: Only 1 scored row (`Grok 4.5`) appears on initial load and `GPQA Diamond` never appears in the Radar table or Grid cards.

---

## 2. Root Cause Analysis ("Why It's Happening")
1. `BENCHMARK_COLUMNS` omitted `gpqaDiamond`.
2. `ModelsPage` Grid cards only checked `sweBench` and `chatbotArenaElo`.
3. `displayLimit = 36` truncated the 48-model list right after `grok-4-5` (#36), hiding rows 37–48 where the remaining 6 verified releases reside.
4. `RadarFilter` had no `'measured'` facet or `'gpqaDiamond'` sort option.

---

## 3. The Fix & Verification

### Solution Architecture
- Follow ADR 0002 strictly: never invent or estimate numbers; only surface existing primary-source verified measurements (`sweBench`, `gpqaDiamond`, `tokensPerSecond`).
- Keep `DEFAULT_FILTER.sort = 'latest'` so newest releases remain first (preserving existing E2E smoke assertions).
- Add `gpqaDiamond` to `BENCHMARK_COLUMNS`, add `'measured'` (`Has benchmarks`) category facet and `'gpqaDiamond'` sort option in `filter.ts`, raise `displayLimit` initial batch to `60` in `ModelsPage.tsx`, and render `gpqaDiamond` / `tokensPerSecond` cells in Grid cards when present.

### Verification Results
- `npm.cmd run test` (`vitest run`): `20` test files passed, `226` tests passed (`columns.test.ts`: `10/10`, `filter.test.ts`: `19/19`)
- `npm.cmd run typecheck`: passed (exit code `0`)
- `npm.cmd run lint`: passed (`0` errors, `1` pre-existing warning)
- `npm.cmd run build` & `npm.cmd run bundle:budget`: passed (`150.8 kB` gzipped / `200 kB` budget)
- `npx.cmd playwright test tests/e2e/a11y.spec.ts tests/e2e/smoke.spec.ts tests/e2e/radar.spec.ts tests/e2e/routing.spec.ts tests/e2e/reading.spec.ts`: `70` passed
