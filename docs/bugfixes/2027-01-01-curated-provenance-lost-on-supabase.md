# Bug Record: Curated benchmark provenance is lost when models are served from Supabase

- **Date**: 2027-01-01
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Catalogue upload (`scripts/uploadModels.ts`), curated provenance (`src/domain/catalog/curated.ts`), catalog composition (`src/domain/catalog/compose.ts`), remote catalogue read (`src/services/dailySync.ts`)

---

## 1. Bug Verification

### Problem Statement

When the app is configured against Supabase, curated scores lose the source and the benchmark form that make them comparable. GPT-5.6 Sol's SWE-bench figure is shown as "Added by you" instead of "Reported by OpenAI", and SWE-bench Pro (64.6) is placed on the same generic "SWE-bench" row as Claude Fable 5's SWE-bench Verified (95), so the comparison can declare the wrong winner.

### Reproduction & Evidence

The daily upload writes `INITIAL_MODELS` as the editor wrote them: bare numbers, no provenance. Composing those rows over the sourced bundled catalogue reproduces the screen:

```text
bundled sol sweBench  { value: 64.6, label: 'SWE-bench Pro', source: 'OpenAI', ... }
composed sol sweBench { value: 64.6 }
sol groups            sourceText → 'Added by you'
                      id → 'reported:SWE-bench'
fable groups          id → 'reported:SWE-bench'   (Verified 95, same row)
```

- **Expected Behavior**: A curated figure keeps its publisher, its date, and the form of the benchmark (Pro vs Verified) after a database round-trip.
- **Actual Behavior**: The remote row overwrites the bundled entry with an unsourced number. The score line has no source, so it is labelled as the reader's own, and both SWE-bench forms collapse into one row.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

1. `scripts/uploadModels.ts` upserts `INITIAL_MODELS` directly. Those entries store `sweBench: 64.6`, not a reading. Provenance lives beside the catalogue and is joined only in the browser, by `withCuratedProvenance`.
2. `composeCatalog` lets a remote row replace the bundled entry with the same id. `settledReadings` turns the bare number into `{ value: 64.6 }` with no `source` or `label`.
3. `carryReadings` only copies a buried reading when the winner has no number. The remote row *has* the number, so the bundled provenance is discarded.
4. `scoreGroups` names a reported row `reported:${reading.label ?? name}`. Without a label, Pro and Verified share `reported:SWE-bench`. `sourceText` prints "Added by you" when `group.source` is absent.

### Code Trace

- `scripts/uploadModels.ts` — upsert of raw `INITIAL_MODELS`
- `src/domain/catalog/compose.ts` — remote overrides bundled by id; `carryReadings` keeps the unsourced winner
- `src/domain/scores/present.ts` — `scoreGroups` / `sourceText`

### Why Safeguards Missed It

The curated tests join provenance on the bundled catalogue. No test uploaded that catalogue, read it back, and composed it. Offline mode never hits the remote layer, so the defect is invisible without Supabase.

---

## 3. The Fix & Verification

### Solution Architecture

- The daily upload writes the same sourced readings the bundled catalogue uses (`withCuratedProvenance`).
- A curated row read back from storage is joined with the provenance table again (`restoreCuratedProvenance`), so rows already in the database heal on read.
- Composition applies that restore after settling readings, so a remote curated row cannot overwrite a sourced bundled entry with a bare number.

### Modified Files & Key Changes

- `scripts/uploadModels.ts`: upload `withCuratedProvenance(INITIAL_MODELS)`.
- `src/domain/catalog/curated.ts`: `restoreCuratedProvenance` for a stored `ModelEntry`.
- `src/domain/catalog/compose.ts`: restore curated provenance when settling an entry.
- `src/services/dailySync.ts`: restore curated provenance on remote rows.
- Tests covering the round-trip, the source line, and distinct SWE-bench identities.

### Self-Healing & Migration

No database migration. The next daily upload writes sourced readings. Until then, every remote read and every composition re-joins provenance for curated ids, so existing unsourced rows stop replacing the bundled figures.

### Verification Results

- [x] Round-trip test: curated provenance and distinct benchmark identities survive
- [x] Full unit suite — 392 passed
- [x] `npm run typecheck`, `npm run lint`, and `npm run build`
