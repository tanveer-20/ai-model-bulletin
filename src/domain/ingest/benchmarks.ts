import type { BenchmarkKey, MeasurementMethod, Observation, SourceId } from '../types';
import { BENCHMARK_KEYS } from '../types';

/**
 * Per-metric provenance stored alongside a benchmark row so each score retains
 * its first-party publisher, observation date, method, and variant/effort label.
 */
export interface ExternalBenchmarkProvenance {
  source: SourceId;
  sourceId: string;
  observedAt: string;
  method: MeasurementMethod;
  label?: string;
}

/**
 * A row of the `external_benchmarks` table.
 */
export interface ExternalBenchmarkRow {
  model_id: string;
  sweBench?: number | null;
  math500?: number | null;
  gpqaDiamond?: number | null;
  mmluPro?: number | null;
  humanEval?: number | null;
  chatbotArenaElo?: number | null;
  tokensPerSecond?: number | null;
  provenance?: Partial<Record<BenchmarkKey, ExternalBenchmarkProvenance>>;
  updated_at?: string;
}

const LABELS: Partial<Record<BenchmarkKey, string>> = {
  sweBench: 'SWE-bench Verified',
  math500: 'MATH-500',
  gpqaDiamond: 'GPQA Diamond',
  mmluPro: 'MMLU-Pro',
  humanEval: 'HumanEval',
  chatbotArenaElo: 'Chatbot Arena Elo',
  tokensPerSecond: 'Output speed',
};

/**
 * Turn a benchmark row into observations that carry their source.
 *
 * A row with no value for a benchmark produces *no* observation for it — the
 * benchmark stays unknown rather than becoming a zero.
 */
export function observationsFromRow(
  row: ExternalBenchmarkRow,
  observedAt: string
): Partial<Record<BenchmarkKey, Observation>> {
  const observations: Partial<Record<BenchmarkKey, Observation>> = {};

  for (const key of BENCHMARK_KEYS) {
    const value = row[key];
    if (typeof value !== 'number' || !Number.isFinite(value)) continue;

    const meta = row.provenance?.[key];
    observations[key] = {
      value,
      source: meta?.source ?? 'external-benchmarks',
      sourceId: meta?.sourceId || row.model_id,
      observedAt: meta?.observedAt || observedAt,
      method: meta?.method ?? 'reported',
      label: meta?.label ?? LABELS[key],
    };
  }

  return observations;
}

/** Index benchmark rows by the source model they describe. */
export function indexBenchmarkRows(rows: ExternalBenchmarkRow[]): Map<string, ExternalBenchmarkRow> {
  const index = new Map<string, ExternalBenchmarkRow>();
  for (const row of rows) {
    if (row?.model_id) index.set(row.model_id, row);
  }
  return index;
}
