-- =============================================================================
-- FrontierRadar — external_benchmarks schema, provenance upgrade & seed purge
-- =============================================================================
-- Idempotent migration:
--   1. Creates `public.external_benchmarks` with per-metric `provenance` JSONB
--      and `updated_at` timestamp when running on a fresh database.
--   2. Adds `provenance` and `updated_at` on existing deployments.
--   3. Purges all previously seeded synthetic/unverified benchmark rows so only
--      CI-ingested, first-party sourced measurements remain (ADR 0002 / ADR 0006).
--   4. Keeps Row Level Security enabled with public read-only SELECT access
--      (`service_role` writes from GitHub Actions bypass RLS).
-- =============================================================================

CREATE TABLE IF NOT EXISTS public.external_benchmarks (
    model_id text PRIMARY KEY,
    "sweBench" numeric,
    "math500" numeric,
    "gpqaDiamond" numeric,
    "mmluPro" numeric,
    "humanEval" numeric,
    "chatbotArenaElo" numeric,
    "tokensPerSecond" numeric,
    provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
    updated_at timestamptz NOT NULL DEFAULT now()
);

-- Upgrade existing deployments that predate per-metric provenance
ALTER TABLE public.external_benchmarks
    ADD COLUMN IF NOT EXISTS provenance jsonb NOT NULL DEFAULT '{}'::jsonb,
    ADD COLUMN IF NOT EXISTS updated_at timestamptz NOT NULL DEFAULT now();

-- Purge synthetic/unverified legacy seed rows (those without provenance); CI
-- (`scripts/syncBenchmarks.ts`) is the single authoritative writer of published
-- external benchmarks, so provenanced rows are preserved across re-runs.
DELETE FROM public.external_benchmarks WHERE provenance = '{}'::jsonb;

-- Allow public read access (anon read-only; service_role writes bypass RLS)
ALTER TABLE public.external_benchmarks ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access" ON public.external_benchmarks;
DROP POLICY IF EXISTS "Allow public insert" ON public.external_benchmarks;
DROP POLICY IF EXISTS "Allow public update" ON public.external_benchmarks;
DROP POLICY IF EXISTS "Allow public delete" ON public.external_benchmarks;
CREATE POLICY "Allow public read access"
    ON public.external_benchmarks
    FOR SELECT
    USING (true);

-- Force PostgREST schema cache reload
NOTIFY pgrst, 'reload schema';
