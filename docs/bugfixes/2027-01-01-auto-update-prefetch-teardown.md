# Bug Record: Daily catalogue commit fails on a late ReleaseSheet import

- **Date**: 2027-01-01
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Unit tests (`src/__tests__/App.sync.test.tsx`), app prefetch (`src/App.tsx`), Daily Auto-Update Models workflow

---

## 1. Bug Verification

### Problem Statement

The scheduled workflow **Daily Auto-Update Models** failed on run [53096188406](https://github.com/tanveer-20/ai-model-bulletin/actions/runs/53096188406) (2027-01-01T05:44Z) at the step **Commit updated catalogue and scores**. The catalogue scripts themselves succeeded. The commit was rejected by the Husky pre-commit hook, which runs `npm run test`.

The previous daily runs on 27–31 December succeeded. The 31 December run committed `bae79f3` after 379 tests passed in 9.05s.

### Reproduction & Evidence

From the failed job log:

```text
Wrote 216 releases to the catalogue (0 new).
Refreshed the committed snapshot (216 releases).
689 readings for 120 of 225 releases.
...
→ lint-staged could not find any staged files matching configured tasks.
> tsc -b
> vitest run

 ✓ src/__tests__/App.sync.test.tsx (3 tests) 324ms
...
 Test Files  36 passed (36)
      Tests  379 passed (379)
     Errors  4 errors

EnvironmentTeardownError: Cannot load '/src/domain/scores/present.ts'
imported from src/components/ReleaseSheet.tsx after the environment was torn down.
This error originated in "src/__tests__/App.sync.test.tsx"
husky - pre-commit script failed (code 1)
```

The same suite is flaky rather than always red: later CI quality jobs on 1 January (`1d28950`, `bcd9c6c`) passed unit tests. Locally, `npx vitest run` also passed on this machine, including under CPU load. The failure is a race between a dynamic import and jsdom teardown.

- **Expected Behavior**: After the snapshot refresh, the workflow commits `liveSyncedCatalog.json`, `scores.json`, and `unplaced-scores.json` when they changed.
- **Actual Behavior**: Pre-commit Vitest reports four unhandled `EnvironmentTeardownError`s and the commit never happens, so the refreshed scores (feeds checked 2027-01-01) stay uncommitted.

The 1 January run wrote **0 new** releases. Grok 5 beta (31 December 2026) is not on OpenRouter (`x-ai/grok-4.7` is still the newest Grok id), so a successful commit that morning would not have added Grok 5. OpenRouter later listed `river/river-1-base` at 2027-01-01T13:53Z, after the failed run.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

`App` prefetches the release sheet and the compare page once the tree is idle, so the first open is not a cold download:

```63:73:src/App.tsx
function prefetchNextSteps(): () => void {
  const run = () => {
    void loadReleaseSheet();
    void loadComparePage();
  };
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(run, { timeout: 4000 });
    return () => window.cancelIdleCallback(handle);
  }
  const timer = window.setTimeout(run, 2000);
  return () => window.clearTimeout(timer);
}
```

jsdom does not implement `requestIdleCallback`, so the test environment uses the 2s timeout. `App.sync.test.tsx` turns on fake timers and, in two of the three cases, advances 16 minutes. That fires the prefetch, which starts `import('./components/ReleaseSheet')`. `ReleaseSheet` statically imports `src/domain/scores/present.ts`.

`afterEach` unmounts the tree and restores real timers, but it does not wait for those in-flight imports. When Vitest tears down the jsdom environment, a still-pending fetch of `present.ts` becomes an unhandled `EnvironmentTeardownError`. All 379 tests can still pass; Vitest then exits 1 because of the unhandled errors. Husky aborts `git commit`.

The workflow file does not run tests itself. The commit step fails because every `git commit` on this repo goes through `.husky/pre-commit`.

### Code Trace

- `src/App.tsx` lines 38–43 and 63–73: lazy `ReleaseSheet` loader and idle prefetch.
- `src/components/ReleaseSheet.tsx` line 5: `import { ... } from '../domain/scores/present'`.
- `src/__tests__/App.sync.test.tsx` lines 91, 111–128, 167–171, 222–226: fake timers, unmount without waiting for the prefetch imports, 16-minute advances that fire the 2s timeout.
- `.husky/pre-commit`: `npm run typecheck` then `npm run test`.
- `.github/workflows/auto-update.yml` lines 68–79: `git commit` of the refreshed JSON.

### Why Safeguards Missed It

The race depends on whether the dynamic import finishes before the worker tears down. Faster runners (the 27–31 December daily jobs, and the 1 January pull-request quality jobs) won the race. The 1 January scheduled job lost it. The tests assert catalogue sync behaviour and never mention the prefetch.

---

## 3. The Fix & Verification

### Solution Architecture

Keep the production prefetch. Make the App sync tests wait until the prefetched modules have finished loading before the environment is torn down. Unmount still cancels a prefetch that has not started; any import that already started is awaited.

Skipping Husky in the workflow would hide the same flake from every other commit, so the hook stays.

### Modified Files & Key Changes

- `src/__tests__/App.sync.test.tsx`: after unmount, await `import('../components/ReleaseSheet')` and `import('../components/ComparePage')`.
- `docs/bugfixes/2027-01-01-auto-update-prefetch-teardown.md`: this record.

### Self-Healing & Migration

No cached client state is involved. The next successful daily run can commit the scores already written on 1 January, plus any OpenRouter release admitted since then (`river/river-1-base` is a candidate; Grok 5 is not on the registry).

### Verification Results

- [x] `src/__tests__/App.sync.test.tsx` passed 15 consecutive runs
- [x] Full unit suite passed 8 consecutive runs (392 tests)
- [x] Production build passes (`npm run build`)
- [x] Linter passes (`npm run lint`)
- [x] Typecheck passes (`npm run typecheck`)
