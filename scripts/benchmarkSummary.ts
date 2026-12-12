import type { ExternalBenchmarkRow } from '../src/domain/ingest/benchmarks';
import { BENCHMARK_KEYS, type BenchmarkKey } from '../src/domain/types';

export interface ExternalBenchmarkSummary {
  totalRows: number;
  withProvenance: number;
  perMetricProvenance: Partial<Record<BenchmarkKey, number>>;
}

/**
 * Summarize loaded `external_benchmarks` rows with total count, rows carrying
 * per-metric provenance, and counts per benchmark key.
 */
export function summarizeExternalBenchmarks(rows: ExternalBenchmarkRow[]): ExternalBenchmarkSummary {
  let withProvenance = 0;
  const perMetricProvenance: Partial<Record<BenchmarkKey, number>> = {};

  for (const row of rows) {
    const provenance = row.provenance;
    if (!provenance) continue;

    let hasAnyMetric = false;
    for (const key of BENCHMARK_KEYS) {
      if (provenance[key]) {
        hasAnyMetric = true;
        perMetricProvenance[key] = (perMetricProvenance[key] ?? 0) + 1;
      }
    }
    if (hasAnyMetric) {
      withProvenance++;
    }
  }

  return {
    totalRows: rows.length,
    withProvenance,
    perMetricProvenance,
  };
}

/**
 * Format a concise human-readable summary string for CLI/CI logging.
 */
export function formatBenchmarkLoadSummary(rows: ExternalBenchmarkRow[]): string {
  const summary = summarizeExternalBenchmarks(rows);
  const metricParts = BENCHMARK_KEYS.flatMap((key) => {
    const count = summary.perMetricProvenance[key];
    return typeof count === 'number' && count > 0 ? [`${key}=${count}`] : [];
  });
  const metricsText = metricParts.length > 0 ? metricParts.join(', ') : 'none';
  return `${summary.totalRows} external benchmark rows (${summary.withProvenance} with per-metric provenance; metrics: ${metricsText})`;
}
