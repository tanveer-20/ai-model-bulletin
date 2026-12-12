import type { ModelEntry } from '../types/model';
import { fetchOpenRouterModels } from '../domain/ingest/fetch';
import { isSupabaseConfigured, supabase } from '../supabaseClient';
import liveCatalogData from '../data/liveSyncedCatalog.json';
import { cleanPriceNumber } from '../utils/formatters';
import { ingestOpenRouter } from '../domain/ingest';
import type { ExternalBenchmarkRow } from '../domain/ingest/benchmarks';
import { legacyIdFor, toLegacyModel } from '../domain/catalog/legacy';
import { COMMUNITY_CREATOR_ID, creatorForSourceId } from '../domain/creators';
import { settledReadings } from '../domain/measurements';

const SYNCED_MODELS_STORAGE_KEY = 'frontier_radar_synced_models_v3';
const LAST_SYNC_TIME_KEY = 'frontier_radar_last_sync_timestamp_v3';

/**
 * Re-derive the creator label of a cached entry from its own source
 * identity (`openrouter:liquidai/lfm-2.5` → LiquidAI, labelled by
 * upstream's "Vendor:" line when the name carries one). Entries whose
 * label is still right come back unchanged.
 */
function healCreatorLabel(model: ModelEntry): ModelEntry {
  const sourceId =
    model.stableId && model.stableId.startsWith('openrouter:') ? model.stableId.slice('openrouter:'.length) : null;
  if (!sourceId || !sourceId.includes('/')) return model;
  const creator = creatorForSourceId(sourceId, model.name);
  if (creator.id === COMMUNITY_CREATOR_ID) return model;
  if (model.creator === creator.displayName && model.creatorLogoColor === creator.color) {
    return model;
  }
  return { ...model, creator: creator.displayName, creatorLogoColor: creator.color };
}

function normalizeCachedModel(model: ModelEntry): ModelEntry {
  const benchmarks = settledReadings(model.benchmarks);
  if (model.pricing) {
    return {
      ...model,
      origin: 'cached' as const,
      benchmarks,
      pricing: {
        ...model.pricing,
        inputPer1M: cleanPriceNumber(model.pricing.inputPer1M),
        outputPer1M: cleanPriceNumber(model.pricing.outputPer1M),
      },
    };
  }
  return { ...model, origin: 'cached' as const, benchmarks };
}

export function loadSavedSyncedModels(): ModelEntry[] {
  try {
    let list: ModelEntry[] = [];
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(SYNCED_MODELS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed;
        }
      }
    }
    if (list.length === 0) {
      // The committed snapshot is *not* a live reading.
      list = (liveCatalogData as unknown as ModelEntry[]) || [];
    }
    // Everything read back from a cache is a cached reading, whatever the
    // snapshot or cache recorded when it was written. Prices are sanitized
    // on the way out, in case a cache was written before the price maths
    // was fixed; so are benchmark readings, in case one was written before
    // a reading had to carry its own number.
    return list.map(normalizeCachedModel);
  } catch (err) {
    console.error('Error loading synced models from storage:', err);
    return ((liveCatalogData as unknown as ModelEntry[]) || []).map(normalizeCachedModel);
  }
}

export function getLastSyncTime(): string {
  try {
    if (typeof localStorage === 'undefined') return 'Just now';
    return localStorage.getItem(LAST_SYNC_TIME_KEY) || 'Just now';
  } catch {
    return 'Just now';
  }
}

/**
 * Refresh the live catalogue.
 *
 * The diff is computed against the *stable identity* of a release
 * (`openrouter:meta/muse-wonder`), not against the base catalogue, so a
 * release that is already tracked is refreshed rather than announced as new
 * on every single sync.
 */
export async function runDailySync(existingIds: Set<string>): Promise<{ newCount: number; models: ModelEntry[] }> {
  const now = new Date();

  try {
    // The raw fetch, not the offline sample: a fallback must never be written
    // into the catalogue as though it were a reading. If the source is
    // unreachable the cached catalogue is kept.
    const [openRouterModels, { data: extBenchmarks }] = await Promise.all([
      fetchOpenRouterModels(),
      isSupabaseConfigured
        ? Promise.resolve(supabase.from('external_benchmarks').select('*')).catch(() => ({ data: null }))
        : Promise.resolve({ data: null }),
    ]);

    const benchmarkRows = ((extBenchmarks ?? []) as ExternalBenchmarkRow[]).filter(
      (row) => row && typeof row.model_id === 'string'
    );

    const cached = loadSavedSyncedModels();

    // Map the cached entries onto stable identities. Entries cached before
    // this change have no stable id, so they are matched through the payload
    // that produced them.
    const legacyToStable = new Map(openRouterModels.map((model) => [legacyIdFor(model.id), `openrouter:${model.id}`]));

    const known = new Set<string>(existingIds);
    for (const model of cached) {
      const stable = model.stableId ?? legacyToStable.get(model.id);
      if (stable) known.add(stable);
    }

    const result = ingestOpenRouter({
      models: openRouterModels,
      benchmarkRows,
      existingIds: known,
      now,
    });

    const refreshed = [...result.newEntries, ...result.updatedEntries].map((entry) =>
      toLegacyModel(entry, now, 'live')
    );
    const refreshedIds = new Set(refreshed.map((model) => model.id));
    // The cached entries carry a stable identity, and so do the refreshed
    // ones. Comparing the two lists by the display-era id alone let the same
    // release appear twice: once from the cache, and once from the reading
    // that had just replaced it.
    const refreshedStableIds = new Set(
      refreshed.map((model) => model.stableId).filter((id): id is string => Boolean(id))
    );
    const retained = cached.filter(
      (model) => !refreshedIds.has(model.id) && !(model.stableId && refreshedStableIds.has(model.stableId))
    );
    // A cached entry keeps the creator label of the moment it was read. The
    // registry's derivation has since become stricter — "Open Community" was
    // the bucket every unfamiliar namespace was filed under — so the retained
    // labels are re-derived from the entry's own source identity. The cache
    // heals itself without waiting on an upstream change.
    const combined = [...refreshed, ...retained].map(healCreatorLabel);

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SYNCED_MODELS_STORAGE_KEY, JSON.stringify(combined));
      localStorage.setItem(
        LAST_SYNC_TIME_KEY,
        new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      );
    }

    return { newCount: result.newCount, models: combined };
  } catch (err) {
    console.error('Error during daily sync:', err);
    return { newCount: 0, models: loadSavedSyncedModels() };
  }
}

export type RemoteCatalogState = 'loading' | 'ready' | 'fallback';

export interface CatalogSyncDependencies {
  isSupabaseConfigured: boolean;
  fetchRemoteModels: () => Promise<{ data: ModelEntry[] | null; error?: { message: string } | null }>;
  runFallbackSync: () => Promise<{ newCount: number; models: ModelEntry[] }>;
}

export interface CatalogSyncResolution {
  remoteState: Exclude<RemoteCatalogState, 'loading'>;
  remoteModels: ModelEntry[];
  fallbackResult: { newCount: number; models: ModelEntry[] } | null;
  remoteError?: string;
}

/**
 * Resolve the browser's read-only catalog source per ADR 0006 Option (b).
 *
 * When Supabase is configured and returns at least one model row, the
 * browser uses the CI-published shared catalogue directly and skips automatic
 * browser-side OpenRouter sync. Otherwise it falls back to local read-only
 * `runDailySync()` (and bundled `liveSyncedCatalog.json` when offline).
 */
export async function resolveCatalogSync({
  isSupabaseConfigured: supabaseConfigured,
  fetchRemoteModels,
  runFallbackSync,
}: CatalogSyncDependencies): Promise<CatalogSyncResolution> {
  let remoteError: string | undefined;

  if (supabaseConfigured) {
    try {
      const { data, error } = await fetchRemoteModels();
      if (error) {
        remoteError = error.message;
      } else if (Array.isArray(data) && data.length > 0) {
        return {
          remoteState: 'ready',
          remoteModels: data,
          fallbackResult: null,
        };
      }
    } catch (err) {
      remoteError = err instanceof Error ? err.message : String(err);
    }
  }

  const fallbackResult = await runFallbackSync();
  return {
    remoteState: 'fallback',
    remoteModels: [],
    fallbackResult,
    ...(remoteError ? { remoteError } : {}),
  };
}
