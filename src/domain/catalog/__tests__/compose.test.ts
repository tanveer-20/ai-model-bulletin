import { describe, expect, it } from 'vitest';
import { composeCatalog } from '../compose';
import type { ModelEntry } from '../../../types/model';

function model(id: string, overrides: Partial<ModelEntry> = {}): ModelEntry {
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

const ids = (models: ModelEntry[]) => models.map((m) => m.id);

describe('composeCatalog', () => {
  it('returns the bundled catalog when the remote catalog is empty', () => {
    const result = composeCatalog({
      bundled: [model('bundled-a'), model('bundled-b')],
    });

    expect(ids(result)).toEqual(['bundled-a', 'bundled-b']);
  });

  it('lets remote models overwrite custom models with the same id', () => {
    const result = composeCatalog({
      custom: [model('shared', { name: 'Custom version' })],
      remote: [model('shared', { name: 'Remote version' })],
    });

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Remote version');
  });

  it('keeps custom models that the remote catalog does not contain', () => {
    const result = composeCatalog({
      custom: [model('custom-only')],
      remote: [model('remote-only')],
    });

    expect(ids(result)).toEqual(['custom-only', 'remote-only']);
  });

  it('adds synced models only when the id is absent', () => {
    const result = composeCatalog({
      remote: [model('known')],
      synced: [model('known'), model('fresh')],
    });

    expect(ids(result)).toEqual(['known', 'fresh']);
    expect(result[0]).toBeDefined();
  });

  it('preserves insertion order of first appearance', () => {
    const result = composeCatalog({
      custom: [model('c1'), model('c2')],
      remote: [model('r1')],
      synced: [model('s1')],
    });

    expect(ids(result)).toEqual(['c1', 'c2', 'r1', 's1']);
  });

  it('returns an empty catalog when no source has entries', () => {
    expect(composeCatalog({})).toEqual([]);
  });

  // KNOWN DEFECT — pinned deliberately so the fix is a reviewed diff.
  // Step 2 (data truth) changes this to "bundled is always merged, remote wins on id".
  it('KNOWN DEFECT: drops every bundled model as soon as the remote catalog returns any row', () => {
    const result = composeCatalog({
      remote: [model('remote-only')],
      bundled: [model('bundled-a'), model('bundled-b')],
    });

    expect(ids(result)).toEqual(['remote-only']);
    expect(ids(result)).not.toContain('bundled-a');
  });
});
