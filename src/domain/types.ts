/**
 * Domain model for the FrontierRadar catalog.
 *
 * The vocabulary here is the vocabulary the product uses. A *release* is a
 * model that exists; a *record* is what we know about it as fact; *editorial*
 * is what we have written about it; an *observation* is a single measurement
 * with a source attached.
 *
 * The split exists for one reason: a number that nobody can source is not a
 * fact, and the previous model (`ModelEntry`) had nowhere to say so — every
 * field was filled in whether or not anything was known.
 */

export type SourceId =
  | 'openrouter'
  | 'huggingface'
  | 'curated'
  | 'external-benchmarks'
  | 'bundled-snapshot'
  | 'epoch-ai'
  | 'lmarena'
  | 'swe-bench';

/** How a measurement came to be. */
export type MeasurementMethod =
  /** Published by the vendor or a benchmark runner. */
  | 'reported'
  /** Measured by us. */
  | 'measured'
  /** Derived from other data — a proxy, not a measurement. */
  | 'estimated';

export const BENCHMARK_KEYS = [
  'sweBench',
  'math500',
  'gpqaDiamond',
  'mmluPro',
  'humanEval',
  'chatbotArenaElo',
  'tokensPerSecond',
] as const;

export type BenchmarkKey = (typeof BENCHMARK_KEYS)[number];

/**
 * A single measurement. `value: null` means *unknown* — it never means zero,
 * and it is never filled with a placeholder number.
 */
export interface Observation<T = number> {
  value: T | null;
  source: SourceId;
  /** Identifier within the source, e.g. `openrouter:meta/muse-wonder`. */
  sourceId: string;
  /** ISO timestamp of the observation. */
  observedAt: string;
  method: MeasurementMethod;
  /** Human label, e.g. "SWE-bench Verified". */
  label?: string;
}

/**
 * A measurement as the interface shows it.
 *
 * The domain's `Observation` is the strict version — every field is
 * required, because an observation that cannot say where it came from is
 * not an observation. This is the loose version that the screens render:
 * the value is what matters, and the rest is what the reader is told about
 * it. Both layers of the catalogue use it, so a curated figure and a
 * tracked one are described in the same words.
 */
export interface Measurement {
  /** The published number. */
  value: number;
  /** Which form of the benchmark, e.g. "SWE-bench Pro". */
  label?: string;
  /** Who published it, e.g. "OpenAI". */
  source?: string;
  /** Where to check it, e.g. "https://openai.com/index/gpt-5-6/". */
  sourceId?: string;
  /** When it was read, e.g. "2026-10-21". */
  observedAt?: string;
  /** How it was obtained. */
  method?: MeasurementMethod;
}

/** How a model can be reached. */
export type FreeTierKind =
  /** The endpoint itself costs nothing. */
  | 'endpoint'
  /** A provider gives a quota away (AI Studio, Copilot, …). */
  | 'provider-quota'
  /** You run the weights yourself. */
  | 'local';

export interface ModelPricing {
  /** USD per 1M input tokens. Null when no fixed price is published. */
  inputPer1M: number | null;
  /** USD per 1M output tokens. Null when no fixed price is published. */
  outputPer1M: number | null;
  /** Null when there is no free access at all. */
  freeTier: { kind: FreeTierKind; note: string } | null;
}

export interface ModelSpecs {
  contextWindowTokens: number;
  maxOutputTokens?: number;
  parameters?: string;
  architecture?: string;
  modality?: string;
  license?: string;
}

export type ReasoningCapability =
  'Native Hybrid' | 'Pure RL Reasoning' | 'Standard' | 'Thinking Slider' | 'Unbound Thinking';

/**
 * What we know about a model as *fact*. Everything here is either sourced or
 * absent. Prose does not live here.
 */
export interface ModelRecord {
  /** Stable identity: `<source>:<sourceId>`, e.g. `openrouter:meta/muse-wonder`. */
  id: string;
  name: string;
  /** Key into the creator registry. */
  creatorId: string;
  version?: string;
  /** ISO date, e.g. `2026-07-28`. */
  releaseDate: string;
  releaseDateFormatted: string;
  /** Identity of the previous generation, when known. */
  predecessorId?: string;
  pricing: ModelPricing;
  specs: ModelSpecs;
  reasoningCapability?: ReasoningCapability;
  links: Record<string, string>;
  source: SourceId;
  /** Identity within the source, e.g. `meta/muse-wonder`. */
  sourceId: string;
  /** When we first saw this release. */
  firstSeenAt: string;
  /** Set when the release is withdrawn or replaced. */
  supersededAt?: string | null;
}

/**
 * What we have *written* about a model. Machine-ingested models have none of
 * this, and the UI renders them without it rather than inventing it.
 */
export interface ModelEditorial {
  headline?: string;
  summaryPoints?: string[];
  badge?: string;
  beatsPredecessor?: {
    highlight: string;
    keyGains: string[];
    benchmarkDelta?: string;
  };
  competesWithFrontier?: {
    stance: string;
    vsAnthropic?: string;
    vsOpenAI?: string;
    keyDifferentiator: string;
  };
  strengths?: string[];
  weaknesses?: string[];
  bestFor?: string[];
}

/** A model as the catalog knows it. */
export interface CatalogEntry {
  record: ModelRecord;
  editorial?: ModelEditorial;
  benchmarks: Partial<Record<BenchmarkKey, Observation>>;
}

/** What we know about a benchmark value, for display. */
export function isKnown(observation: Observation | undefined): observation is Observation & { value: number } {
  return !!observation && observation.value !== null;
}
