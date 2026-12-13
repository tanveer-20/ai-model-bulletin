# Bug Record: Supabase requests hang without a deadline; console floods when the host is unreachable

- **Date**: 2026-12-13
- **Severity**: Low (console noise) / Medium (hanging requests)
- **Status**: Resolved (hang) · Accepted (library retry logging)
- **Impacted Area**: Supabase client (`supabaseClient.ts`)

---

## 1. Bug Verification

### Problem Statement

From a network where the Supabase host resolves but the TLS handshake never completes, production logged 30+ `TypeError: Failed to fetch` / `AuthRetryableFetchError` errors within a minute, and Supabase requests (e.g. `rest/v1/external_benchmarks`) sat "pending" in the network panel.

### Reproduction & Evidence

```
curl -sv https://gyaebxrxympwqnbqbqhu.supabase.co/auth/v1/health
* schannel: failed to receive handshake, need more data        # hangs
network panel: rest/v1/external_benchmarks?select=*  OPTIONS  statusCode: pending
console: [7:40:11 → 7:40:37] TypeError: Failed to fetch … at _a._refreshAccessToken  (×8), AuthRetryableFetchError (×2)
```

- **Expected Behavior**: A request to an unreachable host fails within a bounded time, and the caller's fallback takes over.
- **Actual Behavior**: Requests had no deadline; `runDailySync` awaits `external_benchmarks` inside `Promise.all`, and the Feed awaited `knowledge_posts` (see `2026-12-13-feed-empty-while-server-unreachable.md`), so each inherited the hang.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

- `createClient(url, key)` used the browser `fetch` with no timeout, so a stalled handshake lasts as long as the browser allows.
- The console burst is supabase-js's own session refresh: with a stored `sb-*-auth-token`, `_refreshAccessToken` retries with exponential backoff and logs each failure, then gives up (`AuthRetryableFetchError`). It is bounded (~26s in the capture) and only occurs for a browser holding a session.

### Code Trace

- `src/supabaseClient.ts` `createClient` call.
- `src/services/dailySync.ts` `runDailySync` `Promise.all([... supabase.from('external_benchmarks') ...])`.

### Why Safeguards Missed It

On a normal network requests settle quickly, and unit tests mock the client.

---

## 3. The Fix & Verification

### Solution Architecture

`src/supabaseFetch.ts` `fetchWithTimeout` gives every Supabase request a 10s deadline (an `AbortController`, combined with the caller's own signal via `AbortSignal.any` or a fallback), and the client is created with `global: { fetch: fetchWithTimeout }`. A stalled request now rejects like any network error and every existing fallback (cached catalogue, curriculum-only Feed) applies.

The library's bounded retry logging is left as is: silencing it would mean patching supabase-js or swallowing real auth errors.

### Modified Files & Key Changes

- `src/supabaseFetch.ts` (new): `fetchWithTimeout`, `SUPABASE_REQUEST_TIMEOUT_MS`.
- `src/supabaseClient.ts`: client uses `fetchWithTimeout`.
- `src/services/__tests__/supabaseFetch.test.ts` (new): a never-answered request is aborted at the deadline; a caller's abort still works.

### Self-Healing & Migration

None; no persisted state.

### Verification Results

- [x] New tests pass (`npx vitest run`: 307 passed)
- [x] Production build passes (`npm.cmd run build`)
- [x] Linter passes (`npm.cmd run lint`)
- [x] Local dev server pointed at the blocked host (dummy key): the catalogue reached "Live reading" immediately with one `Error fetching Supabase models` log. The network closed the connection quickly on this run, so the deadline itself is covered by the unit test; the session-refresh burst needs a stored session and was not reproduced as a guest.
