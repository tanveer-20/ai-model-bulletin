# Bug Record: `public.admin_accounts` can expose administrator emails

- **Date**: 2027-01-01
- **Severity**: High
- **Status**: Resolved (code) / Action required (live database)
- **Impacted Area**: `supabase-admin.sql`

---

## 1. Bug Verification

### Problem Statement

`supabase-admin.sql` creates `public.admin_accounts`, a view that selects administrator ids, emails, and roles from `auth.users`. The view is in the public schema, is not `security_invoker`, and the script never revokes access. On a typical Supabase project, `anon` and `authenticated` can read public views, so those columns may be readable through the API. No application code uses the view.

### Reproduction & Evidence

```sql
CREATE OR REPLACE VIEW public.admin_accounts AS
  SELECT
    id,
    email,
    raw_app_meta_data ->> 'role' AS role
  FROM auth.users
  WHERE raw_app_meta_data ->> 'role' = 'admin';
```

A search of the repository finds this definition and one documentation mention. Nothing in `src/` or `scripts/` queries the view.

- **Expected Behavior**: Administrator emails are not readable by anonymous or signed-in clients. Unused administrative listings are not published in `public`.
- **Actual Behavior**: Re-running the admin script recreates a public view over `auth.users` with no grant lockdown.

---

## 2. Root Cause Analysis ("Why It's Happening")

### Mechanism of Failure

The view was added as a convenience when role-based admin landed. In Postgres, a view in `public` is part of the API surface. Without `security_invoker`, it runs as its owner and can read `auth.users`. Without `REVOKE`, default grants on the public schema can leave `SELECT` open to `anon` and `authenticated`.

### Code Trace

- `supabase-admin.sql` — `CREATE OR REPLACE VIEW public.admin_accounts`

### Why Safeguards Missed It

The admin script's comments describe `knowledge_posts` policies. The view was treated as an internal helper, but it was created in `public` and never granted down.

---

## 3. The Fix & Verification

### Solution Architecture

Drop the unused view. Revoke access from `PUBLIC`, `anon`, and `authenticated` before dropping, so a re-run cannot leave a readable listing behind. The script stays idempotent: missing views and missing roles are skipped.

### Modified Files & Key Changes

- `supabase-admin.sql`: stop creating the view; revoke and drop it if it exists.
- A unit test that the script no longer publishes the view and that the revoke/drop path is re-runnable.

### Self-Healing & Migration

The SQL file only changes what a future run of the script does. **The live Supabase project must be checked and fixed separately**: this environment cannot reach it. On the live project, confirm whether `public.admin_accounts` exists and who can `SELECT` it, then revoke and drop it (re-running the updated `supabase-admin.sql` is the intended path).

### Verification Results

- [x] Script no longer creates the view
- [x] Revoke + drop is safe to re-run
- [x] Full unit suite — 392 passed
- [ ] Live project grants checked by the owner
