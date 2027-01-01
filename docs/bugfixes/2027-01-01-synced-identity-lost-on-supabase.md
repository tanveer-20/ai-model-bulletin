# Bug Record: Synced models read back from Supabase are treated as curated

- **Date**: 2027-01-01
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Catalogue writer (`scripts/autoUpdate.ts`), identity (`src/domain/catalog/legacy.ts`), remote read (`src/services/dailySync.ts`), specs presentation (`src/domain/catalog/present.ts`)

---

## 1. Bug Verification

### Problem Statement

A release tracked from OpenRouter is written to Supabase without `stableId` or `origin`, because the table has no columns for them. When the browser reads that row back, nothing restores those fields. The release is then treated as curated: placeholder specs (8,192 output tokens, Transformer, Commercial API) are shown as facts, and paid / `:free` variants are not deduplicated.

### Reproduction & Evidence

A stored synced row with a `synced-` id and an OpenRouter link, and with `stableId` / `origin` removed:

```text
syncState     → 'none'
knownSpecs    → Architecture: Transformer, Longest answer: 8,192 tokens, Licence: Commercial API
isPadding     → false
prune of paid + :free siblings → both ids kept
```

- **Expected Behavior**: A synced row keeps or reconstructs its source identity. Placeholders stay hidden. Variant dedup still applies.
- **Actual Behavior**: Missing `origin` and `stableId` make `syncState` return `'none'`, so the padding is shown, and `pruneSupersededVariants` cannot see the OpenRouter id.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

1. `toDatabaseRow` in `scripts/autoUpdate.ts` strips `stableId`, `origin`, and `isUserAdded` before upsert. That is required by the current table shape.
2. `syncState` treats a release as synced only when `origin` is set or `stableId` starts with `openrouter:`. A database row has neither, so it is `'none'` (curated).
3. `knownSpecs` and `isPadding` hide padding only when `syncState !== 'none'`.
4. `pruneSupersededVariants` reads the source id from `stableId`. Without it, `:free` siblings and the canonical endpoint both stay.

The `synced-` id prefix and `links.openRouter` still identify the release; the read path never used them for this.

### Code Trace

- `scripts/autoUpdate.ts` — `toDatabaseRow`
- `src/domain/catalog/legacy.ts` — `syncState`
- `src/domain/catalog/present.ts` — `knownSpecs`, `isPadding`
- `src/services/dailySync.ts` — `resolveCatalogSync` / `pruneSupersededVariants`

### Why Safeguards Missed It

Cache and snapshot tests keep `stableId` and `origin`. The remote-read tests used factory rows and did not strip those fields the way the writer does. Composition already folds a server copy into a curated release via the OpenRouter link, which hid the missing identity for curated names but not for synced-only releases.

---

## 3. The Fix & Verification

### Solution Architecture

On read, reconstruct identity from the OpenRouter link and treat a `synced-` id as a cached reading when `origin` is missing. Dedup then sees the source id, and padding stays hidden. Writes still strip the columns the table does not have.

### Modified Files & Key Changes

- `src/domain/catalog/legacy.ts`: `restoreSyncedIdentity`; `syncState` recognises a `synced-` id.
- `src/services/dailySync.ts`: restore identity before pruning remote (and cached) rows.
- Tests for identity restore, hidden placeholders, and paid/free dedup.

### Self-Healing & Migration

No schema change. Existing database rows heal on the next catalogue read: identity is reconstructed from `links.openRouter`, and origin is treated as cached.

### Verification Results

- [x] Tests cover identity, placeholders, and dedup
- [x] Full unit suite — 392 passed
- [x] `npm run typecheck`, `npm run lint`, and `npm run build`
