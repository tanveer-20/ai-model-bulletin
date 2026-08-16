-- ==============================================================================
-- AI Model Bulletin - Supabase Security Lockdown
-- ==============================================================================
-- INSTRUCTIONS: 
-- 1. Copy this entire script.
-- 2. Go to your Supabase Dashboard (https://supabase.com/dashboard)
-- 3. Click on the "SQL Editor" on the left sidebar.
-- 4. Paste this script and click "Run".
-- ==============================================================================

-- 1. Enable Row Level Security (RLS) on the models table
-- This turns OFF all default access. If a policy doesn't explicitly allow it, it is blocked.
ALTER TABLE public.models ENABLE ROW LEVEL SECURITY;

-- 2. Drop any existing policies to ensure we start from a clean slate
DROP POLICY IF EXISTS "Allow public read access" ON public.models;
DROP POLICY IF EXISTS "Allow public insert" ON public.models;
DROP POLICY IF EXISTS "Allow public update" ON public.models;
DROP POLICY IF EXISTS "Allow public delete" ON public.models;

-- 3. Create a strict READ-ONLY policy for the public (Anonymous Users)
-- This allows anyone (like your React frontend) to SELECT (read) the data,
-- but absolutely prevents them from INSERTing, UPDATEing, or DELETEing.
CREATE POLICY "Allow public read access" 
ON public.models 
FOR SELECT 
USING (true);

-- NOTE: 
-- Your automated GitHub Actions (autoUpdate.ts) will bypass these policies
-- by using the SUPABASE_SERVICE_ROLE_KEY, which acts as a superuser.
-- The VITE_SUPABASE_ANON_KEY used by your website is now strictly read-only!

-- ==============================================================================
-- SUCCESS! Your database is now completely secure from unauthorized modification.
-- ==============================================================================
