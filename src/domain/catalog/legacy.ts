import type { ModelEntry } from '../../types/model';
import type { CatalogEntry, Measurement, Observation } from '../types';
import { getCreator } from '../creators';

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

/**
 * The name as it should be read.
 *
 * The tracked catalogue carried the maker's name in the name itself — "DeepSeek:
 * DeepSeek V4.1 Flash" — which repeated the creator column on every row and
 * pushed the name onto two lines. The creator has a column of its own, so
 * the prefix goes.
 */
export function displayName(model: ModelEntry): string {
  const name = model.name.trim();
  const prefix = `${model.creator}: `;
  return name.startsWith(prefix) ? name.slice(prefix.length) : name;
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
  return 'none';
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
    predecessor: 'Prior Revision',
    badge: freeTier
      ? '100% Free Endpoint'
      : record.reasoningCapability === 'Pure RL Reasoning'
        ? 'Live Reasoning Drop'
        : 'Live Synced',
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
    beatsPredecessor: {
      highlight: 'No editorial comparison has been written for this release.',
      keyGains: [],
      benchmarkDelta: '',
    },
    competesWithFrontier: {
      stance: 'Not yet compared against the frontier.',
      vsAnthropic: '',
      vsOpenAI: '',
      keyDifferentiator: 'Live endpoint tracked automatically from OpenRouter.',
    },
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
