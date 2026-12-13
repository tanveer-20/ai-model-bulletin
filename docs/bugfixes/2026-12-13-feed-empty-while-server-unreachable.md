# Bug Record: Feed shows "0 articles / No saved articles" while the server is unreachable

- **Date**: 2026-12-13
- **Severity**: High
- **Status**: Resolved
- **Impacted Area**: Components (`KnowledgeFeed`), Feed domain

---

## 1. Bug Verification

### Problem Statement

With "All Topics" selected, the Feed on production showed "0 articles" and the empty state "No saved articles — Tap the Save bookmark…", although the curriculum (146 posts) ships with the app.

### Reproduction & Evidence

From a network where the Supabase host does not complete a TLS handshake (requests stay pending, then fail with `net::ERR_CONNECTION_CLOSED`), open https://ai-model-bulletin.vercel.app/#/feed:

```
{ count: "0 articles", empty: true }   // after 4s+, "All Topics" active
```

- **Expected Behavior**: The curriculum renders immediately; published posts join it if and when the server answers. The empty state names the view it is empty for.
- **Actual Behavior**: Nothing rendered until the `knowledge_posts` request settled; the empty state always spoke about saved articles.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

`fetchPosts` loaded the curriculum and cleared `isLoadingPool`, but only called `setDbPosts`/`setShuffled` *after* awaiting the Supabase query, which had no timeout. In the window between, `isLoadingPool === false` and `allPosts.length === 0`, so the empty state rendered — and that empty state's copy was hard-coded to the Saved tab.

### Code Trace

- `src/components/KnowledgeFeed.tsx` `fetchPosts` (old L58–97): state set after the awaited query.
- `src/components/KnowledgeFeed.tsx` empty state (old L542–550): fixed "No saved articles" copy.

### Why Safeguards Missed It

The component has no tests, and on a fast network the query settles quickly enough that the gap is invisible.

---

## 3. The Fix & Verification

### Solution Architecture

New `src/domain/feed/pool.ts` holds the pure parts: `rowToPost`, `mergePublishedPosts` (a published post replaces the curriculum post of the same title in place; new ones append, so nothing on screen moves), `withTimeout` (8s cap, resolves to a fallback on reject), and `emptyFeedMessage(activeTag)`. The component now sets the curriculum on screen first, then layers published posts over it when they arrive.

### Modified Files & Key Changes

- `src/domain/feed/pool.ts` (new): pool helpers above.
- `src/domain/feed/__tests__/pool.test.ts` (new): merge order, row mapping, timeout/reject fallback, empty-state copy per tab.
- `src/components/KnowledgeFeed.tsx`: curriculum first; server posts merged with timeout; empty-state copy from `emptyFeedMessage`.

### Self-Healing & Migration

None needed; no persisted state changed. `kf_saved`/`kf_liked` are untouched.

### Verification Results

- [x] New tests pass (`npx vitest run`: 296 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Verified on local dev server with Supabase unreachable: "146 articles" and 5 articles rendered within 1.5s; Saved tab says "No saved articles"; All Topics shows no empty state
