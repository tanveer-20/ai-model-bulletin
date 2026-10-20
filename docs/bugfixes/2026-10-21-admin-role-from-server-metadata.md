# Bug Record: Administration Granted by Session Instead of by Role

- **Date**: 2026-10-21
- **Severity**: High
- **Status**: Resolved (code) / Action required (database policy)
- **Impacted Area**: `src/App.tsx`, `src/components/LoginPage.tsx`, `src/components/KnowledgeFeed.tsx`, `src/services/session.ts`, `supabase-admin.sql`

---

## 1. Bug Verification

### Problem Statement
The application treated *any signed-in account* as an administrator. `isAdmin` was set from the presence of a Supabase session, and the admin publisher wrote straight to the `knowledge_posts` table from the browser. There was no role, and no row-level security on that table, so **any account that could sign in could publish into the knowledge base** — and the table's own policy was not defined anywhere in the repository.

### Reproduction & Evidence
Before the fix (`src/App.tsx`):

```ts
supabase.auth.getSession().then(({ data: { session } }) => {
  setSession(session);
  if (session) {
    setIsAdmin(true);      // ← any session is an admin
    setHasEnteredApp(true);
  }
});
```

and `src/components/LoginPage.tsx`:

```ts
if (data.user) {
  onAdminLogin();          // ← success is enough
}
```

`supabase-security.sql` covered the `models` table only; there was no `knowledge_posts` table definition, no policy, and no migration.

- **Expected Behavior**: publishing requires an account that has been granted administrator rights.
- **Actual Behavior**: signing in granted administrator rights.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure
1. **The role was inferred from authentication, not from authorization.** The code had a single boolean, `isAdmin`, derived from `!!session`. Authentication (who you are) and authorization (what you may do) were collapsed into one concept.
2. **The decision lived in the browser.** A client-side flag is advisory by definition: it controls what the interface *shows*, never what the database *allows*. With no RLS on `knowledge_posts`, the browser's own insert was the only gate, and it was open to anyone.
3. **No schema in the repository.** The `knowledge_posts` table existed only in the live database, so the policy that should have protected it was never version-controlled, reviewed, or deployed.

### Why previous safeguards did not catch it
There was no automated test of any kind before 2026-10-21, and the accessibility sweep added then does not inspect authorization. The defect was only visible by reading the authentication code.

---

## 3. The Fix & Verification

### Solution Architecture
1. **The role comes from server-controlled metadata.** Supabase's `app_metadata` cannot be written by a client, so it is a trustworthy place to keep a role. `roleFromUser()` reads `app_metadata.role` and grants `admin` only on an exact match; `user_metadata` (client-writable) is explicitly ignored.
2. **A single session module.** `src/services/session.ts` exposes `useSession()` → `{ session, role, isAdmin, loading }`. `App.tsx` no longer keeps its own session state, so there is one place that decides who the user is.
3. **The database enforces it too.** `supabase-admin.sql` creates `knowledge_posts` if it is missing, enables row-level security, allows anonymous `SELECT`, and allows `INSERT`/`UPDATE`/`DELETE` only where `auth.jwt() -> 'app_metadata' ->> 'role' = 'admin'`. The client flag and the database policy now agree.
4. **Failure is reported honestly.** If the insert is refused, the publisher says *"Not published: …"* in the error colour instead of claiming success and logging a warning to the console.

### Modified Files
- `src/services/session.ts` *(new)*: `roleFromUser()`, `useSession()`.
- `src/services/__tests__/session.test.ts` *(new)*: the role rules, including that a client-writable role is ignored.
- `src/App.tsx`: the ad-hoc session state replaced by `useSession()`; the logout handler no longer flips an admin flag.
- `src/components/LoginPage.tsx`: `onAdminLogin` → `onSignedIn`; the copy no longer implies that signing in grants publishing rights.
- `src/components/KnowledgeFeed.tsx`: a refused publish is reported as an error, not as a success.
- `supabase-admin.sql` *(new)*: the table, the RLS policies and an `admin_accounts` view.

### Verification Results
- [x] Unit tests — 91 passed, including 4 that pin the role rules.
- [x] `npm run typecheck`, `npm run lint` and `npm run build` pass.
- [x] `npm run e2e` — 48 passed (the sign-in path and the settings page are covered).
- [ ] **Action required on the database**: run `supabase-admin.sql` in the Supabase SQL editor, then grant the role to your own account:
  ```sql
  update auth.users
     set raw_app_meta_data = '{"role":"admin"}'
   where email = 'you@example.com';
  ```
  Until this is run, the code is correct but the database is still open, and publishing from the browser will be refused.

### Residual risk
- A signed-in account without the role now sees the guest experience, including no publisher. The interface already hid the publisher from guests, so no screen disappears for an administrator whose role has not been granted yet — they will simply not see it until the role is set.
