import type { ModelEntry } from '../types/model';

/**
 * Test factories.
 *
 * A single builder for `ModelEntry` so the unit suites do not each carry
 * their own copy of the 25-field shape.
 */
export function makeModel(id: string, overrides: Partial<ModelEntry> = {}): ModelEntry {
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
    benchmarks: {},
    strengths: [],
    weaknesses: [],
    bestFor: [],
    links: {},
    ...overrides,
  };
}

/** A model that looks like one produced by the OpenRouter sync pipeline. */
export function makeSyncedModel(id: string, overrides: Partial<ModelEntry> = {}): ModelEntry {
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
