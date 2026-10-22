Feature Specification: The Synced Catalogue Speaks With Honest Names

- **Date**: 2026-10-22
- **Author**: Pair-Programming Session
- **Status**: Implemented
- **Scope**: Data Sync | Frontend

---

## 1. Problem Statement

### User Need & Context

The deployed radar's table was unreadable twice over. The styling was
swallowed by the CSS regression (see
`docs/bugfixes/2026-10-22-swallowed-table-styles.md`) — and behind the
broken layout, the render-side data was wrong in its own rights:

- `creatorForSourceId` filed every namespace the registry hadn't
  catalogued under one "Open Community" bucket, with one indigo dot. Half
  the synced list — Elorian, XingChen, Reflection, Inception, Pareto's
  publisher, LiquidAI, ScaleDown — was labelled as nobody in particular.
- Upstream names carry their own clutter: a maker prefix whose spelling
  disagrees with the column ("Meta: Muse Spark Open" above "Meta AI"), and
  a "(free)" suffix ("MiniMax M3.1 Flash (free)") that restates the pricing
  column's "Free Tier".
- The committed bundle shipped the bucket label baked in: 10 of 30 tracked
  entries said "Open Community".

### User Stories & Acceptance Criteria
- [x] An unknown namespace becomes its own creator — labelled by the upstream name's own "Vendor:" line when it carries one ("LiquidAI", "XingChen"), otherwise by the prettified slug ("Unbiased" for `~unbiased/pareto-latest`).
- [x] A derived creator never borrows a brand colour: its dot is neutral grey. Registry creators keep theirs (MiniMax pink, Meta AI blue, NVIDIA green).
- [x] The buckets remain only where they mean something: unnamespaced sources and legacy free-text labels.
- [x] The name column drops a maker prefix that restates the creator column — including across alias spellings ("Meta" / "Meta AI") — and drops the "(free)" suffix; a coloned name that is not a maker prefix ("NetHack: Ascended") is kept.
- [x] Already-cached entries in a reader's browser heal themselves without waiting on upstream: the sync merge re-derives the label from the entry's own source identity.
- [x] The "Open Community" string no longer appears in the bundle, the table, or the detail page.

### Non-goals
- Renaming upstream names like "Pareto Latest" — the name is the source's own; the duplicated Pareto rows are distinct real endpoints.
- Touching the ingest policy (which releases are worth tracking) — that rides with ADR 0006.

---

## 2. The Best Approach

### Evaluated Alternatives
1. **Option A: keep the bucket.** Rejected — "Open Community" over a dozen real publishers with a shared indigo dot was the loudest lie on the screen.
2. **Option B: hard-code the missing labs into the registry.** Rejected — the registry can't pre-know every namespace; the next unknown one would reappear as a bucket.
3. **Option C (Selected): unknown namespaces name themselves.** The namespace is the publisher's identity (the registry's founding rule); synthesis extends it instead of contradicting it, with render-time name cleanup on top.

### Design & Architecture
- `src/domain/creators.ts`: `creatorForSourceId` resolves an unknown namespace through `syntheticCreator(slug, name)` — cached (`Map` keyed by slug + label) so identity stays stable; label = upstream's `"Vendor:"` line, else prettified slug; colour = `var(--text-muted)`.
- `src/domain/catalog/legacy.ts`: `displayName` strips the creator prefix on loose agreement (case/punctuation-insensitive flat compare) or when the registry maps both spellings onto one lab — and never when that mapping collapses into the unlabelled bucket or the prefix disagrees entirely. The `(free)` suffix goes.
- `src/services/dailySync.ts`: `healCreatorLabel` runs over every merged entry, re-deriving `creator`/`creatorLogoColor` from `stableId` (`openrouter:liquidai/lfm-2.5` → LiquidAI). Old caches heal on the next sync rather than carrying the bucket forward forever.
- `src/data/liveSyncedCatalog.json`: the same derivation applied once now — the 10 bucketed entries read their real publishers; the bundle no longer ships the lie.
- `src/domain/__tests__/creators.test.ts`: the bucket-fallback test is rewritten to assert synthesis, naming rules and neutral colour; `displayName` gains cases for prefixes, alias labs, the free suffix and non-maker colons.

---

## 3. Implementation & Validation

### Modified / Created Files
- `src/domain/creators.ts`, `src/domain/catalog/legacy.ts`, `src/services/dailySync.ts`
- `src/data/liveSyncedCatalog.json` (surgical: 10 entries)
- `src/domain/__tests__/creators.test.ts`
- `tests/e2e/visual.spec.ts-snapshots/*` (regenerated; every one reviewed)

### Verification & Testing
- [x] Unit tests — 206 passed (4 new `displayName` cases, rewritten registry case)
- [x] End-to-end — 86 passed, then a clean re-run
- [x] Typecheck, lint, production build, bundle budget pass
- [x] Every surface re-read against the production build: the table reads "MiniMax | MiniMax (pink) · M3.1 Flash | Free Tier", "Glimpse | Elorian (grey)" and "Pareto 26.10 | Unbiased (grey)" with no collision anywhere.

### Follow-ups
- ADR 0006 decides who is allowed to write the catalogue at all (browser vs scheduled job).
- Ingest still counts every free endpoint as noteworthy; with honest names that is survivable, but the policy deserves its own pass.
