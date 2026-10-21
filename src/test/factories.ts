import type { ModelEntry } from '../types/model';
import type { BenchmarkKey, Measurement } from '../domain/types';

/**
 * Test factories.
 *
 * A single builder for `ModelEntry` so the unit suites do not each carry
 * their own copy of the 25-field shape.
 *
 * The benchmarks may be written as plain numbers — `sweBench: 80` — and are
 * turned into readings, so a test can say what it means without repeating
 * the shape of a measurement.
 */
type ModelOverrides = Partial<Omit<ModelEntry, 'benchmarks'>> & {
  benchmarks?: Partial<Record<BenchmarkKey, number | Measurement>>;
};

export function makeModel(id: string, overrides: ModelOverrides = {}): ModelEntry {
  const { benchmarks, ...rest } = overrides;

  const readings: Partial<Record<BenchmarkKey, Measurement>> = {};
  for (const [key, value] of Object.entries(benchmarks ?? {})) {
    if (value === undefined) continue;
    readings[key as BenchmarkKey] =
      typeof value === 'number' ? { value, source: 'Test Lab' } : value;
  }

  return {
    id,
    name: id,
    creator: 'Test Lab',
    creatorLogoColor: '#000000',
    version: '1.0',
    releaseDate: '2026-01-01',
    releaseDateFormatted: 'Jan 1, 2026',
    predecessor: 'None',
    badge: 'Test',
    categories: [],
    headline: 'Test model',
    summaryPoints: [],
    beatsPredecessor: { highlight: '', keyGains: [], benchmarkDelta: '' },
    competesWithFrontier: { stance: '', vsAnthropic: '', vsOpenAI: '', keyDifferentiator: '' },
    specs: {
      parameters: '',
      architecture: '',
      contextWindowTokens: 128000,
      contextWindowDisplay: '128k tokens',
      maxOutputTokens: 8192,
      reasoningCapability: 'Standard',
      modality: 'Text',
      license: 'MIT',
    },
    pricing: { inputPer1M: 1, outputPer1M: 2, isFreeTier: false, freeTierDetails: '' },
    benchmarks: readings,
    strengths: [],
    weaknesses: [],
    bestFor: [],
    links: {},
    ...rest,
  };
}

/** A model that looks like one produced by the OpenRouter sync pipeline. */
export function makeSyncedModel(id: string, overrides: ModelOverrides = {}): ModelEntry {
  return makeModel(id, {
    version: 'Live Sync',
    predecessor: 'Prior Revision',
    badge: 'Live Synced',
    categories: ['ultra-fast'],
    specs: {
      parameters: 'Cloud Routed',
      architecture: 'Transformer',
      contextWindowTokens: 128000,
      contextWindowDisplay: '128k tokens',
      maxOutputTokens: 8192,
      reasoningCapability: 'Standard',
      modality: 'Text, Code',
      license: 'Commercial API',
    },
    isUserAdded: false,
    ...overrides,
  });
}
