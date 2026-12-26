# Bug Record: Curated models listed twice after the nightly sync

- **Date**: 2026-12-26
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Catalogue composition (`src/domain/catalog/compose.ts`)

---

## 1. Bug Verification

### Problem Statement
After the nightly job of 26 December, 11 flagship models appear twice: GPT-5.6 Sol, Terra and Luna, GPT-5.5, Claude Fable 5, Grok 4.5 and 4.6, Kimi K3, Kimi K2.7 Code, Gemini 3.5 Flash and Gemini 3.7 Flash.

### Reproduction & Evidence
The Supabase `models` table held 246 rows after the job, 221 of them synced. It contained both `kimi-k3` and `synced-moonshotai-kimi-k3`, and both `claude-fable-5` and `synced-anthropic-claude-fable-5`.

The live site showed 246 releases. Running the merge code on its database response reproduced the 11 pairs. Three new tests in `compose.test.ts` failed the same way:

```
expected [ 'kimi-k3', 'synced-moonshotai-kimi-k3' ] to deeply equal [ 'kimi-k3' ]
```

- **Expected Behavior**: one entry per release, with the curated text and any score only the synced copy has.
- **Actual Behavior**: the curated entry and its synced copy are both listed.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
`composeCatalog` folded synced copies into curated entries only for the `synced` layer, the committed snapshot. Rows from the server went through `apply`, which matches by id alone, and a synced copy has its own id.

Server rows are also stored without `stableId`, so matching by name alone would miss Kimi K3, whose curated name carries a note.

### Code Trace
- `src/domain/catalog/compose.ts`: `apply(remote)` and `slugKey`.

### Why Safeguards Missed It
The job used to store only the 30 newest releases, and none of those was a copy of a curated one. Removing that cap (see `2026-12-25-older-releases-pushed-out.md`) stored every release. The folding tests covered only the `synced` layer.

---

## 3. The Fix & Verification

### Solution Architecture
Server rows with a synced id go through the same folding as the snapshot, and go first because their scores are fresher. Such a row is identified by its OpenRouter link when it has no stable id. Other server rows behave as before.

### Modified Files & Key Changes
- `src/domain/catalog/compose.ts`: one folding step shared by both layers; `slugKey` reads the OpenRouter link of a synced row.
- `src/domain/catalog/__tests__/compose.test.ts`: folding from the server, score precedence, and a sibling release that must stay separate.

### Self-Healing & Migration
None needed. Folding happens when the page loads, so the rows already stored are handled and nothing is deleted from the database.

### Verification Results
- [x] The three new tests fail before the fix and pass after it
- [x] On the live database response the list goes from 246 to 235. The 11 entries removed are exactly the copies
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)

Two pairs of separate OpenRouter endpoints still share a displayed name: Muse Ember 1.1 with its free tier, and Gemini 3.1 Flash Image with its preview. Neither involves a curated entry, so this fix leaves them alone.
