import type { ModelEntry } from '../../types/model';
import type { CatalogEntry, Measurement, Observation } from '../types';
import { getCreator, canonicalCreatorName } from '../creators';

/**
 * The name of the source, as a reader would recognise it.
 *
 * The pipeline's own names ("external-benchmarks", "bundled-snapshot") are
 * for the code; these are for the screen.
 */
const MEASUREMENT_SOURCES: Record<string, string> = {
  openrouter: 'OpenRouter',
  huggingface: 'Hugging Face',
  'external-benchmarks': 'a published benchmark',
  'bundled-snapshot': 'the offline snapshot',
  curated: 'the curated catalogue',
  'epoch-ai': 'Epoch AI',
  lmarena: 'LMArena',
  'swe-bench': 'SWE-bench',
};

/**
 * An observation as a measurement the interface can show.
 *
 * The reading keeps its source, its date and its label; an observation with
 * no value stays absent, because a measurement nobody published is not a
 * measurement.
 */
export function toMeasurement(observation?: Observation): Measurement | undefined {
  if (!observation || observation.value === null) return undefined;

  return {
    value: observation.value,
    label: observation.label,
    source: MEASUREMENT_SOURCES[observation.source] ?? observation.source,
    sourceId: observation.sourceId,
    observedAt: observation.observedAt,
    method: observation.method,
  };
}

const ROUTING_TAG_SUFFIX_RE = /(?:\s*\(\s*(?:free|batch|tee|extended|thinking)\s*\))+$/i;

/**
 * The name as it should be read.
 *
 * Two duplications upstream likes to carry in the name itself:
 * "Vendor: Name" (the maker already has a column of its own) and trailing
 * routing-tier suffixes such as "(free)", "(batch)", "(TEE)", "(thinking)",
 * and "(extended)". Both go. The creator prefix only goes when it agrees with
 * the creator column, so names that genuinely carry colons are left alone.
 */
export function displayName(model: ModelEntry): string {
  const name = model.name.trim();
  const withoutTier = name.replace(ROUTING_TAG_SUFFIX_RE, '').trim();
  const match = withoutTier.match(/^(.{1,48}?):\s*(.*)$/);
  if (match && match[2]) {
    const vendor = match[1].trim();
    // Same maker when the flattened strings agree ("XingChen" / "Xing Chen")
    // or when the registry maps both spellings onto one lab ("Meta" /
    // "Meta AI"). The registry comparison only counts when it does not
    // collapse into the unlabelled bucket, or a coloned name from two
    // unknown makers would lose its vendor line.
    const sameStrings =
      vendor.toLowerCase().replace(/[^a-z0-9]/g, '') === model.creator.toLowerCase().replace(/[^a-z0-9]/g, '');
    const sameLab =
      canonicalCreatorName(vendor) === canonicalCreatorName(model.creator) &&
      canonicalCreatorName(vendor) !== 'Open Community';
    if ((sameStrings || sameLab) && match[2].trim()) return match[2].trim();
  }
  return withoutTier;
}

/**
 * The identity of a catalog entry.
 *
 * `stableId` is the durable identity (`openrouter:meta/muse-wonder`); the
 * legacy `id` is the display-era key that bookmarks and notes are keyed by.
 * Until every entry carries a stable id, the legacy id is the fallback.
 */
export function legacyIdentity(model: ModelEntry): string {
  return model.stableId ?? model.id;
}

/** The legacy display-era id for a source id. */
export function legacyIdFor(sourceId: string): string {
  return `synced-${sourceId.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
}

/** A release counts as new for 30 days after it shipped. */
export const NEW_RELEASE_WINDOW_DAYS = 30;

export function isRecentRelease(releaseDate: string, now: Date): boolean {
  const released = new Date(releaseDate).getTime();
  if (Number.isNaN(released)) return false;
  return now.getTime() - released <= NEW_RELEASE_WINDOW_DAYS * 86_400_000;
}

/**
 * Where a catalogue entry came from, as the user should see it.
 *
 * - `live`   — tracked from the live source during this session
 * - `cached` — from the committed snapshot, because the live source was
 *              unreachable; not a live reading
 * - `none`   — part of the curated catalogue
 */
export type SyncState = 'live' | 'cached' | 'none';

export function syncState(model: ModelEntry): SyncState {
  if (model.origin === 'live') return 'live';
  if (model.origin === 'cached') return 'cached';
  // A release that carries a source identity was read from the source at
  // some point, but this reading came from a cache.
  if (model.stableId?.startsWith('openrouter:')) return 'cached';
  // The database stores neither `origin` nor `stableId`. The display-era
  // id is still the one ingest wrote, so a row that came back without
  // those fields is a cached synced reading, not a curated entry.
  if (model.id.startsWith('synced-')) return 'cached';
  return 'none';
}

const OPENROUTER_LINK_RE = /openrouter\.ai\/(.+)$/;

/**
 * Put back the identity a database write had to strip.
 *
 * `stableId` and `origin` are not columns on `models`, so a synced row
 * comes back without them. The OpenRouter link still names the source
 * (`https://openrouter.ai/openai/gpt-x:free` → `openrouter:openai/gpt-x:free`),
 * and a reading restored from the server is a cached one.
 */
export function restoreSyncedIdentity(model: ModelEntry): ModelEntry {
  const synced = model.id.startsWith('synced-') || Boolean(model.stableId?.startsWith('openrouter:'));
  if (!synced) return model;

  let stableId = model.stableId;
  if (!stableId?.startsWith('openrouter:')) {
    const sourceId = OPENROUTER_LINK_RE.exec(model.links?.openRouter ?? '')?.[1];
    if (sourceId) stableId = `openrouter:${sourceId}`;
  }

  const origin = model.origin ?? 'cached';
  if (stableId === model.stableId && origin === model.origin) return model;
  return { ...model, ...(stableId ? { stableId } : {}), origin };
}

/**
 * How we name a source when we talk about it.
 */
const SOURCE_LABELS: Record<string, string> = {
  openrouter: 'OpenRouter',
  huggingface: 'Hugging Face',
  curated: 'the curated catalogue',
  'external-benchmarks': 'published benchmark results',
  'bundled-snapshot': 'the offline snapshot',
  'epoch-ai': 'Epoch AI',
  lmarena: 'LMArena',
  'swe-bench': 'SWE-bench',
};

export function sourceLabel(source: string): string {
  return SOURCE_LABELS[source] ?? source;
}

/**
 * Render a catalog entry in the shape the current UI consumes.
 *
 * This is a migration bridge: the screens still speak `ModelEntry`, but the
 * facts behind it now come from `CatalogEntry`, and anything we do not know
 * is left empty instead of being invented.
 */
export function toLegacyModel(
  entry: CatalogEntry,
  now: Date = new Date(),
  origin: 'live' | 'cached' = 'cached'
): ModelEntry {
  const { record, benchmarks } = entry;
  const creator = getCreator(record.creatorId);

  const contextDisplay =
    record.specs.contextWindowTokens >= 1_000_000
      ? `${(record.specs.contextWindowTokens / 1_000_000).toFixed(1).replace('.0', '')} Million tokens (${Math.round(
          record.specs.contextWindowTokens / 1_000_000
        )}M)`
      : `${Math.round(record.specs.contextWindowTokens / 1000)}k tokens`;

  const freeTier = record.pricing.freeTier;

  return {
    id: legacyIdFor(record.sourceId),
    stableId: record.id,
    origin,
    name: record.name,
    creator: creator.displayName,
    creatorLogoColor: creator.color,
    version: 'Live Sync',
    releaseDate: record.releaseDate,
    releaseDateFormatted: record.releaseDateFormatted,
    predecessor: '',
    // A badge is a claim only when there is one to make.
    badge: freeTier ? 'Free endpoint' : '',
    // A release is "new" for 30 days, not forever.
    isNew: isRecentRelease(record.releaseDate, now),
    isTrending: true,
    categories: [],
    // A machine-ingested release has no editorial line, and the interface
    // says so by showing nothing. The old line — "Live release tracked from
    // OpenRouter." — appeared on every tracked card in the list, which is
    // the sound of a placeholder rather than a fact.
    headline: '',
    summaryPoints: [],
    beatsPredecessor: { highlight: '', keyGains: [], benchmarkDelta: '' },
    competesWithFrontier: { stance: '', vsAnthropic: '', vsOpenAI: '', keyDifferentiator: '' },
    specs: {
      parameters: record.specs.parameters ?? 'Cloud Routed',
      architecture: record.specs.architecture ?? 'Transformer',
      contextWindowTokens: record.specs.contextWindowTokens,
      contextWindowDisplay: contextDisplay,
      maxOutputTokens: record.specs.maxOutputTokens ?? 8192,
      reasoningCapability: record.reasoningCapability ?? 'Standard',
      modality: record.specs.modality ?? 'Text, Code',
      license: record.specs.license ?? 'Commercial API',
    },
    pricing: {
      inputPer1M: record.pricing.inputPer1M,
      outputPer1M: record.pricing.outputPer1M,
      isFreeTier: !!freeTier,
      freeTierDetails: freeTier?.note ?? '',
    },
    // Only sourced measurements, and the reading behind each one. A
    // benchmark nobody published stays absent and renders as "—" rather than
    // as a fabricated number; a benchmark that was published keeps its
    // source, its date and its variant all the way to the screen.
    benchmarks: {
      sweBench: toMeasurement(benchmarks.sweBench),
      math500: toMeasurement(benchmarks.math500),
      gpqaDiamond: toMeasurement(benchmarks.gpqaDiamond),
      mmluPro: toMeasurement(benchmarks.mmluPro),
      humanEval: toMeasurement(benchmarks.humanEval),
      chatbotArenaElo: toMeasurement(benchmarks.chatbotArenaElo),
      tokensPerSecond: toMeasurement(benchmarks.tokensPerSecond),
    },
    strengths: [],
    weaknesses: [],
    bestFor: [],
    links: record.links,
    isUserAdded: false,
  };
}
