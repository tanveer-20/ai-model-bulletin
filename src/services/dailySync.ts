import type { ModelEntry } from '../types/model';
import { fetchOpenRouterModels } from '../domain/ingest/fetch';
import { isSupabaseConfigured, supabase } from '../supabaseClient';
import liveCatalogData from '../data/liveSyncedCatalog.json';
import { cleanPriceNumber } from '../utils/formatters';
import { ingestOpenRouter } from '../domain/ingest';
import type { ExternalBenchmarkRow } from '../domain/ingest/benchmarks';
import { legacyIdFor, restoreSyncedIdentity, toLegacyModel } from '../domain/catalog/legacy';
import { restoreCuratedProvenance } from '../domain/catalog/curated';
import { COMMUNITY_CREATOR_ID, creatorForSourceId } from '../domain/creators';
import { settledReadings } from '../domain/measurements';
import { carryReadings } from '../domain/catalog/compose';
import { canonicalModelId, isNonPrimaryRoutingVariant } from '../domain/ingest/openrouter';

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

const NON_PRIMARY_TIER_NAME_RE = /\(\s*(?:batch|tee|extended|thinking|nitro|floor)\s*\)\s*$/i;

function openRouterSourceId(model: ModelEntry): string | null {
  return model.stableId && model.stableId.startsWith('openrouter:') ? model.stableId.slice('openrouter:'.length) : null;
}

/**
 * Apply ingest's variant rules to a list that was written before them.
 *
 * Ingest rejects non-primary routing tiers (`:batch`, `:tee`, …) and folds a
 * `:free` sibling into its canonical endpoint, but only for what it reads
 * now. A cache entry is retained until a fresh reading replaces it, and a
 * tier ingest no longer admits is never read again, so it was retained
 * forever and rendered as a second row under the same display name. The
 * list is pruned by the same rules, so the cache heals itself on read.
 * Order is kept; earlier entries (the fresh readings) win a tie.
 */
export function pruneSupersededVariants(models: ModelEntry[]): ModelEntry[] {
  const kept: ModelEntry[] = [];
  const indexByCanonical = new Map<string, number>();

  for (const raw of models) {
    const model = restoreSyncedIdentity(raw);
    const sourceId = openRouterSourceId(model);
    // Routers were listed before ingest learned that nobody released them.
    if (sourceId?.startsWith('openrouter/')) continue;
    if (sourceId ? isNonPrimaryRoutingVariant(sourceId) : NON_PRIMARY_TIER_NAME_RE.test(model.name)) continue;

    if (!sourceId) {
      kept.push(model);
      continue;
    }

    const key = canonicalModelId(sourceId).toLowerCase();
    const at = indexByCanonical.get(key);
    if (at === undefined) {
      indexByCanonical.set(key, kept.length);
      kept.push(model);
      continue;
    }

    // Prefer the canonical endpoint over its ":free" sibling.
    const keptIsFree = /:free$/i.test(openRouterSourceId(kept[at]) ?? '');
    if (keptIsFree && !/:free$/i.test(sourceId)) kept[at] = model;
  }

  return kept;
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
        inputPer1M: model.pricing.inputPer1M === null ? null : cleanPriceNumber(model.pricing.inputPer1M),
        outputPer1M: model.pricing.outputPer1M === null ? null : cleanPriceNumber(model.pricing.outputPer1M),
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
    // The committed snapshot is *not* a live reading. It fills in what this
    // browser's own cache never saw, which may be older than the app itself.
    const cachedIds = new Set(list.map((model) => model.id));
    list = [...list, ...(liveCatalogData as unknown as ModelEntry[]).filter((model) => !cachedIds.has(model.id))];
    // Everything read back from a cache is a cached reading, whatever the
    // snapshot or cache recorded when it was written. Prices are sanitized
    // on the way out, in case a cache was written before the price maths
    // was fixed; so are benchmark readings, in case one was written before
    // a reading had to carry its own number.
    return pruneSupersededVariants(list.map(normalizeCachedModel));
  } catch (err) {
    console.error('Error loading synced models from storage:', err);
    return pruneSupersededVariants(((liveCatalogData as unknown as ModelEntry[]) || []).map(normalizeCachedModel));
  }
}

/**
 * When the catalogue was last read, or '' if it never has been. It used to
 * default to "Just now", so a first visit said "Cached reading, read at Just
 * now" about a committed snapshot nobody had read.
 */
export function getLastSyncTime(): string {
  try {
    if (typeof localStorage === 'undefined') return '';
    return localStorage.getItem(LAST_SYNC_TIME_KEY) || '';
  } catch {
    return '';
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
export interface SyncResult {
  newCount: number;
  models: ModelEntry[];
  /** The source could not be read, so `models` is what was already saved. */
  failed?: boolean;
}

export async function runDailySync(existingIds: Set<string>): Promise<SyncResult> {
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

    // A refresh that reached OpenRouter but not external_benchmarks has no
    // readings of its own. It used to replace the cached entry wholesale, so
    // a published score turned into a dash on every partially failed sync.
    // The fresh reading wins key by key; a key it cannot read keeps the
    // cached one, with its provenance.
    const cachedByIdentity = new Map<string, ModelEntry>();
    for (const model of cached) {
      cachedByIdentity.set(model.id, model);
      if (model.stableId) cachedByIdentity.set(model.stableId, model);
    }
    const refreshed = [...result.newEntries, ...result.updatedEntries].map((entry) => {
      const fresh = toLegacyModel(entry, now, 'live');
      const previous = (fresh.stableId && cachedByIdentity.get(fresh.stableId)) || cachedByIdentity.get(fresh.id);
      return previous ? carryReadings(fresh, previous) : fresh;
    });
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
    const combined = pruneSupersededVariants([...refreshed, ...retained].map(healCreatorLabel));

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
    return { newCount: 0, models: loadSavedSyncedModels(), failed: true };
  }
}

export type RemoteCatalogState = 'loading' | 'ready' | 'fallback';

export interface CatalogSyncDependencies {
  isSupabaseConfigured: boolean;
  fetchRemoteModels: () => Promise<{ data: ModelEntry[] | null; error?: { message: string } | null }>;
  runFallbackSync: () => Promise<SyncResult>;
}

export interface CatalogSyncResolution {
  remoteState: Exclude<RemoteCatalogState, 'loading'>;
  remoteModels: ModelEntry[];
  fallbackResult: SyncResult | null;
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
          // The shared table can hold rows written before ingest's
          // variant rules, so they are held to the same rules here.
          remoteModels: pruneSupersededVariants(data.map(restoreCuratedProvenance)),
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
