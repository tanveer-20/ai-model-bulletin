---
status: accepted
date: 2026-12-12
---

# The catalogue is written by GitHub Actions CI, and the browser only reads

GitHub Actions CI (`scripts/autoUpdate.ts` via `.github/workflows/auto-update.yml`) is the single authoritative writer to Supabase (`models` and `external_benchmarks` tables) and commits and pushes the refreshed `src/data/liveSyncedCatalog.json` back to `main`, so Vercel deployments and offline readers always get fresh benchmarks. The browser is a read-only consumer of the shared catalogue: it reads from Supabase when reachable and falls back to the bundled `liveSyncedCatalog.json` snapshot, only falling back to browser-side OpenRouter sync when Supabase is unconfigured or unreachable — without writing to the shared database.

Previously (when this ADR was `open`), the catalogue had two writers: the scheduled CI job that wrote to Supabase, and the browser, which re-read OpenRouter on a timer and merged the result into what the reader saw. That dual-writer behaviour remained because the application has to work with no Supabase configuration at all, but it carried two costs: it made a reader's catalogue differ from the published one (making a change from one reader visible to the next), and it kept the "30 new drops" churn that the single-writer design was meant to remove. On 2026-12-12, option (b) was accepted.

**Considered options**: (a) keep the browser writer and label every reading with where it came from (rejected — keeps reader divergence and catalogue churn); (b) make GitHub Actions CI the single authoritative writer to Supabase and the bundled `src/data/liveSyncedCatalog.json` snapshot, while the browser reads from Supabase and falls back to the bundled snapshot (or local-only OpenRouter sync when Supabase is unconfigured/unreachable, without writing to the shared database) (**accepted**); (c) run the scheduled job often enough that a browser writer is unnecessary (rejected as insufficient without also stopping browser writes to the shared database and refreshing the bundled snapshot).

**Consequences**: the published catalogue is the same for every reader, Vercel deployments and offline readers always ship an up-to-date `src/data/liveSyncedCatalog.json` snapshot pushed by CI, and environments without Supabase configured still work locally without mutating shared state.
