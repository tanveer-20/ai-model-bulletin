import { toLegacyModel } from '../catalog/legacy';
import type { ModelEntry } from '../../types/model';
import { ingestOpenRouter } from './index';
import type { ExternalBenchmarkRow } from './benchmarks';

export interface SnapshotOptions {
  models: Parameters<typeof ingestOpenRouter>[0]['models'];
  benchmarkRows?: ExternalBenchmarkRow[];
  now: Date;
  limit?: number;
}

/**
 * Build the committed catalogue snapshot.
 *
 * The snapshot is what the application reads when the live source is
 * unreachable, so it is built by the same pipeline that builds the live
 * catalogue — and, like it, it contains only what was actually measured.
 */
export function buildSnapshot({
  models,
  benchmarkRows = [],
  now,
  limit = 30,
}: SnapshotOptions): ModelEntry[] {
  const result = ingestOpenRouter({
    models,
    benchmarkRows,
    // A snapshot is written from scratch, so nothing is "already known".
    existingIds: new Set<string>(),
    now,
    limit,
  });

  return result.newEntries.map((entry) => toLegacyModel(entry, now));
}
