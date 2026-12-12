import type { BenchmarkKey } from '../types';

/**
 * Explicit alias and effort-tier policy for external benchmark matching.
 *
 * Used in Step 3 of `matchExternalBenchmarks` before structural fallback so
 * vendor naming quirks (omitted prefixes, missing version numbers, or
 * documented default effort tiers) resolve deterministically without fuzzy
 * matching.
 */
export interface CuratedBenchmarkAlias {
  /** OpenRouter base ID (e.g. `amazon/ergo-1.0`), `canonical_slug`, or `hugging_face_id`. */
  openRouterId: string;
  /** External source model stems (stripped of effort suffixes, case-insensitive). */
  externalIds: string[];
  /** Explicit effort-tier policy when the source publishes multiple tiers for this release. */
  defaultEffortTier?: string;
  /** Per-benchmark effort-tier overrides when sources differ by benchmark. */
  effortTierByBenchmark?: Partial<Record<BenchmarkKey, string>>;
}

export const CURATED_BENCHMARK_ALIASES: readonly CuratedBenchmarkAlias[] = [
  {
    openRouterId: 'amazon/ergo-1.0',
    externalIds: ['ergo', 'ergo-1.0'],
  },
  {
    openRouterId: 'deepseek/deepseek-v4.1-flash-1017',
    externalIds: ['deepseek-v4.1-flash', 'deepseek-v4-1-flash', 'deepseek-ai/deepseek-v4.1-flash'],
  },
  {
    openRouterId: 'anthropic/claude-haiku-4.5',
    externalIds: ['claude-haiku-4-5-20251001', 'claude-4.5-haiku'],
  },
  {
    openRouterId: 'openai/gpt-5-nano',
    externalIds: ['gpt-5-nano-2025-08-07'],
  },
  {
    openRouterId: 'qwen/qwen3.7-max',
    externalIds: ['qwen3.7-max', 'qwen-3.7-max'],
  },
];
