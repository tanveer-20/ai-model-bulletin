import { describe, expect, it } from 'vitest';
import { restoreCuratedProvenance, withCuratedProvenance } from '../curated';
import type { CuratedModel, ModelEntry } from '../../../types/model';

function curated(overrides: Partial<CuratedModel> = {}): CuratedModel {
  return {
    id: 'gpt-5-6-sol',
    name: 'GPT-5.6 Sol',
    creator: 'OpenAI',
    creatorLogoColor: '#10A37F',
    version: '1.0',
    releaseDate: '2026-07-09',
    releaseDateFormatted: 'Jul 9, 2026',
    predecessor: 'GPT-5.5',
    badge: 'Test',
    categories: [],
    headline: '',
    summaryPoints: [],
    beatsPredecessor: { highlight: '', keyGains: [], benchmarkDelta: '' },
    competesWithFrontier: { stance: '', vsAnthropic: '', vsOpenAI: '', keyDifferentiator: '' },
    specs: {
      parameters: '',
      architecture: '',
      contextWindowTokens: 1050000,
      contextWindowDisplay: '1,050,000 tokens (1.05M)',
      maxOutputTokens: 128000,
      reasoningCapability: 'Standard',
      modality: 'Text',
      license: 'MIT',
    },
    pricing: { inputPer1M: 4, outputPer1M: 20, isFreeTier: false, freeTierDetails: '' },
    benchmarks: { sweBench: 64.6, gpqaDiamond: 94.6 },
    strengths: [],
    weaknesses: [],
    bestFor: [],
    links: {},
    ...overrides,
  };
}

describe('withCuratedProvenance', () => {
  it('turns a plain number into a reading with its source', () => {
    const [model] = withCuratedProvenance([curated()]);

    expect(model.benchmarks.sweBench?.value).toBe(64.6);
    expect(model.benchmarks.sweBench?.source).toBe('OpenAI');
    expect(model.benchmarks.sweBench?.sourceId).toContain('openai.com');
    expect(model.benchmarks.sweBench?.observedAt).toBe('2026-10-21');
    expect(model.benchmarks.sweBench?.method).toBe('reported');
  });

  it('names the form of the benchmark', () => {
    const [model] = withCuratedProvenance([curated()]);

    // SWE-bench Verified and SWE-bench Pro are different benchmarks.
    expect(model.benchmarks.sweBench?.label).toBe('SWE-bench Pro');
    expect(model.benchmarks.gpqaDiamond?.label).toBe('GPQA Diamond');
  });

  it('does not show a figure nobody published', () => {
    const [model] = withCuratedProvenance([
      curated({ id: 'never-verified', benchmarks: { sweBench: 99 } }),
    ]);

    expect(model.benchmarks.sweBench).toBeUndefined();
  });

  it('leaves a release with no benchmarks alone', () => {
    const [model] = withCuratedProvenance([curated({ benchmarks: {} })]);

    expect(model.benchmarks).toEqual({});
  });

  it('keeps the rest of the entry as it was written', () => {
    const [model] = withCuratedProvenance([curated()]);

    expect(model.name).toBe('GPT-5.6 Sol');
    expect(model.pricing.inputPer1M).toBe(4);
    expect(model.specs.contextWindowTokens).toBe(1050000);
  });
});

describe('restoreCuratedProvenance', () => {
  it('re-joins provenance onto a stored row that only kept the number', () => {
    const stored = {
      ...curated(),
      benchmarks: { sweBench: 64.6, gpqaDiamond: 94.6 },
    } as unknown as ModelEntry;

    const restored = restoreCuratedProvenance(stored);

    expect(restored.benchmarks.sweBench).toEqual(
      expect.objectContaining({
        value: 64.6,
        label: 'SWE-bench Pro',
        source: 'OpenAI',
        sourceId: 'https://openai.com/index/gpt-5-6/',
      })
    );
    expect(restored.benchmarks.gpqaDiamond?.label).toBe('GPQA Diamond');
  });

  it('leaves a release the reader added as they wrote it', () => {
    const added = {
      ...curated(),
      isUserAdded: true,
      benchmarks: { sweBench: { value: 12 } },
    } as unknown as ModelEntry;

    expect(restoreCuratedProvenance(added).benchmarks.sweBench).toEqual({ value: 12 });
  });
});
