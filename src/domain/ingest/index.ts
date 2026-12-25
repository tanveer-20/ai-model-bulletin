import {
  canonicalModelId,
  isNonPrimaryRoutingVariant,
  isOpenRouterFloatingAlias,
  classify,
  isNoteworthy,
  isWithinCatalogue,
  toModelRecord,
  type NoteworthyPolicy,
  type OpenRouterModel,
  DEFAULT_POLICY,
} from './openrouter';
import { indexBenchmarkRows, observationsFromRow, type ExternalBenchmarkRow } from './benchmarks';
import type { CatalogEntry } from '../types';

export interface IngestOptions {
  /** Models straight from the source. */
  models: OpenRouterModel[];
  /** Rows of measured benchmark values, keyed by source model id. */
  benchmarkRows?: ExternalBenchmarkRow[];
  /** Identities already present in the catalog, e.g. `openrouter:meta/muse-wonder`. */
  existingIds: Set<string>;
  /** Injected so the result is deterministic and testable. */
  now: Date;
  policy?: NoteworthyPolicy;
  /** Maximum number of *new* releases to admit in one pass. */
  limit?: number;
}

export interface IngestResult {
  /** Releases not seen before. */
  newEntries: CatalogEntry[];
  /** Releases already in the catalog, refreshed with current facts. */
  updatedEntries: CatalogEntry[];
  /** How many of `newEntries` are genuinely new — the number the UI reports. */
  newCount: number;
}

/**
 * Turn a source payload into catalog entries.
 *
 * The identity of a release is `openrouter:<source id>`, and the diff is
 * computed against that identity. The previous implementation compared only
 * against the *base* catalog, so every release already in the synced cache
 * was reported as new on every single sync.
 */
export function ingestOpenRouter({
  models,
  benchmarkRows = [],
  existingIds,
  now,
  policy = DEFAULT_POLICY,
  limit = Infinity,
}: IngestOptions): IngestResult {
  const benchmarkIndex = indexBenchmarkRows(benchmarkRows);
  const observedAt = now.toISOString();

  // Deduplicate noteworthy models by canonical base slug before capping at `limit`,
  // preferring canonical non-`:free` endpoints over `:free` siblings when both exist.
  // A release is admitted when any of its endpoints is. Judging each endpoint
  // alone let a `:free` sibling in and kept the paid one out, so a model with a
  // price was listed as free.
  const admittedKeys = new Set(
    models
      .filter((model) => isWithinCatalogue(model, now, policy) && isNoteworthy(model, now, policy))
      .map((model) => canonicalModelId(model.id).toLowerCase())
  );
  const byCanonicalId = new Map<string, OpenRouterModel>();
  for (const model of models) {
    if (isOpenRouterFloatingAlias(model.id) || isNonPrimaryRoutingVariant(model.id)) continue;
    if (!admittedKeys.has(canonicalModelId(model.id).toLowerCase())) continue;

    const canonicalKey = canonicalModelId(model.id).toLowerCase();
    const existing = byCanonicalId.get(canonicalKey);
    if (!existing) {
      byCanonicalId.set(canonicalKey, model);
      continue;
    }

    const existingIsFreeSuffix = /:free$/i.test(existing.id.trim());
    const incomingIsFreeSuffix = /:free$/i.test(model.id.trim());
    if (existingIsFreeSuffix && !incomingIsFreeSuffix) {
      byCanonicalId.set(canonicalKey, model);
    } else if (existingIsFreeSuffix === incomingIsFreeSuffix && (model.created ?? 0) > (existing.created ?? 0)) {
      byCanonicalId.set(canonicalKey, model);
    }
  }

  const sorted = Array.from(byCanonicalId.values()).sort((a, b) => (b.created ?? 0) - (a.created ?? 0));

  const admitted: { entry: CatalogEntry; isNew: boolean }[] = [];
  const seen = new Set<string>();

  for (const model of sorted) {
    if (admitted.length >= limit) break;

    const record = toModelRecord(model, now);
    if (seen.has(record.id)) continue;
    seen.add(record.id);

    const row = benchmarkIndex.get(model.id);
    const entry: CatalogEntry = {
      record,
      benchmarks: row ? observationsFromRow(row, observedAt) : {},
    };

    admitted.push({ entry, isNew: !existingIds.has(record.id) });
  }

  const newEntries = admitted.filter((item) => item.isNew).map((item) => item.entry);
  const updatedEntries = admitted.filter((item) => !item.isNew).map((item) => item.entry);

  return { newEntries, updatedEntries, newCount: newEntries.length };
}

export { classify, isNoteworthy, toModelRecord };
export type { ExternalBenchmarkRow, NoteworthyPolicy, OpenRouterModel };
