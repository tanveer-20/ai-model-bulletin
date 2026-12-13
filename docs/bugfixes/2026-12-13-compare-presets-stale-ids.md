# Bug Record: Compare presets stage nothing, or stale releases

- **Date**: 2026-12-13
- **Severity**: Medium
- **Status**: Resolved
- **Impacted Area**: Components (`ComparePage`), Compare domain

---

## 1. Bug Verification

### Problem Statement

The four showdown presets on `#/compare` were lists of hard-coded ids. Three of them were broken, and the fourth was stale; the empty state also said the presets were "below" when they sit above it.

### Reproduction & Evidence

Local dev server, `#/compare`, clicking each preset in turn:

```
2026 Frontier Titans     3/3 RELEASES   (GPT-5.6 Sol, Claude Fable 5, Gemini 3.7 Flash — months old)
Open Weights Giants      2/3 RELEASES   ('deepseek-r2' does not exist)
Autonomous Code SOTA     0/3 RELEASES   ('claude-3-7-sonnet', 'deepseek-v3', 'gpt-4-5' do not exist)
Speed & Cost Optimizers  0/3 RELEASES   ('gemini-2-0-flash', 'gpt-4o-mini', 'deepseek-v3' do not exist)
```

`grep -rl "id: '<id>'" src/data` returns 0 for each missing id.

- **Expected Behavior**: Every preset stages three current releases that exist in the catalogue.
- **Actual Behavior**: Presets silently staged nothing or fewer than three; the "Frontier" set never moved on.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

`handleApplyPreset(ids)` toggles each id; an id that is not in the catalogue matches nothing, so the preset quietly stages less. The ids were written against an older catalogue and nothing tied them to the data.

### Code Trace

- `src/components/ComparePage.tsx` preset buttons (~L146–180) and empty-state button (~L489).
- `src/components/ComparePage.tsx` empty-state copy "presets below" (~L486).

### Why Safeguards Missed It

The e2e smoke test only exercises "Frontier Titans", whose three ids still existed.

---

## 3. The Fix & Verification

### Solution Architecture

New `src/domain/compare/presets.ts` builds presets as rules over the catalogue:

- **Frontier Titans**: the newest release with benchmark readings from each of OpenAI, Anthropic, Google (falls back to the newest if a lab has none measured).
- **Open Weights Giants**: `open-weight` releases, measured first, then newest.
- **Autonomous Code SOTA**: top three by SWE-bench.
- **Speed & Cost Optimizers**: cheapest blended price (3:1 input:output) among measured, paid releases.

Every id comes from the catalogue, so a preset can never name a missing release; buttons are disabled if a rule finds nothing. The label drops the hard-coded "2026". The copy now says "above".

### Modified Files & Key Changes

- `src/domain/compare/presets.ts` (new): `buildShowdownPresets`.
- `src/domain/compare/__tests__/presets.test.ts` (new): existence, frontier pick, coding/open-weight ranking, cost ranking.
- `src/components/ComparePage.tsx`: presets from `buildShowdownPresets(allModels)`; copy fix; label "Frontier Titans".
- `tests/e2e/{smoke,fingerprint,visual}.spec.ts`: selector `/Frontier Titans/i`.

### Self-Healing & Migration

None; presets are derived on render. Staged comparisons in user data are unchanged.

### Verification Results

- [x] New tests pass (`npx vitest run`)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server: all four presets stage 3/3; empty state reads "presets above"
