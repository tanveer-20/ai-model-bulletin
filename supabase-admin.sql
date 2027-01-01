-- =============================================================================
-- AI Model Bulletin — administration access
-- =============================================================================
-- Run this in the Supabase SQL editor (https://supabase.com/dashboard → SQL).
-- It is idempotent: safe to run again after changing the policies.
--
-- WHAT THIS CHANGES
--   1. Ensures the `knowledge_posts` table exists with the shape the
--      application writes.
--   2. Turns on Row Level Security for it.
--   3. Lets anybody read posts, but only an account whose
--      `app_metadata.role` is exactly 'admin' may create, change or remove
--      them. Until now, "admin" was decided by the browser, which meant any
--      signed-in account could publish.
--
-- GRANTING THE ROLE TO YOURSELF (once):
--   update auth.users
--      set raw_app_meta_data = '{"role":"admin"}'
--    where email = 'you@example.com';
--
-- `raw_app_meta_data` is server-controlled and cannot be set by a user from
-- the client, which is what makes the policy trustworthy.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- 1. The table
-- -----------------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS public.knowledge_posts (
  id            text PRIMARY KEY,
  title         text NOT NULL,
  author        text,
  author_role   text,
  avatar_color  text,
  summary       text,
  paragraphs    jsonb DEFAULT '[]'::jsonb,
  bullets       jsonb,
  pro_tip       text,
  code_snippet  text,
  tags          jsonb DEFAULT '[]'::jsonb,
  read_time     text,
  created_at    timestamptz NOT NULL DEFAULT now()
);

-- -----------------------------------------------------------------------------
-- 2. Row Level Security
-- -----------------------------------------------------------------------------
ALTER TABLE public.knowledge_posts ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access" ON public.knowledge_posts;
DROP POLICY IF EXISTS "Allow admin insert" ON public.knowledge_posts;
DROP POLICY IF EXISTS "Allow admin update" ON public.knowledge_posts;
DROP POLICY IF EXISTS "Allow admin delete" ON public.knowledge_posts;

-- Everyone may read the published curriculum.
CREATE POLICY "Allow public read access"
  ON public.knowledge_posts
  FOR SELECT
  USING (true);

-- Only an account whose server-side metadata says it is an admin may publish.
CREATE POLICY "Allow admin insert"
  ON public.knowledge_posts
  FOR INSERT
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "Allow admin update"
  ON public.knowledge_posts
  FOR UPDATE
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  WITH CHECK (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

CREATE POLICY "Allow admin delete"
  ON public.knowledge_posts
  FOR DELETE
  USING (
    (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- -----------------------------------------------------------------------------
-- 3. Administrator listing
-- -----------------------------------------------------------------------------
-- An earlier version of this script created `public.admin_accounts`, a view
-- over `auth.users` that listed administrator ids, emails and roles. The
-- application never read it. A view in `public` is reachable through the
-- API, and without a grant lockdown `anon` and `authenticated` may be able
-- to select it. Drop it, and revoke leftover access first, so a re-run of
-- this script cannot leave the listing exposed.
--
-- The live project is not updated by committing this file. After deploying,
-- check the live grants and re-run this script there.
DO $$
DECLARE
  api_role text;
BEGIN
  IF to_regclass('public.admin_accounts') IS NULL THEN
    RETURN;
  END IF;

  EXECUTE 'REVOKE ALL ON TABLE public.admin_accounts FROM PUBLIC';

  FOREACH api_role IN ARRAY ARRAY['anon', 'authenticated']
  LOOP
    IF EXISTS (SELECT 1 FROM pg_roles WHERE rolname = api_role) THEN
      EXECUTE format('REVOKE ALL ON TABLE public.admin_accounts FROM %I', api_role);
    END IF;
  END LOOP;
END $$;

DROP VIEW IF EXISTS public.admin_accounts;

-- =============================================================================
-- SUCCESS
--   The `models` table keeps its read-only public policy (supabase-security.sql).
--   `knowledge_posts` is now read-only for the public and writable only by
--   accounts you have explicitly promoted.
-- =============================================================================
