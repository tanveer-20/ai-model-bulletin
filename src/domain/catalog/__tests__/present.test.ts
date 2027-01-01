import { describe, expect, it } from 'vitest';
import { makeSyncedModel } from '../../../test/factories';
import type { ModelEntry } from '../../../types/model';
import { nextOrder, orderReleases } from '../order';
import { INITIAL_MODELS } from '../../../data/modelsData';
import { withCuratedProvenance } from '../curated';
import { ago, contextLabel, isPadding, knownSpecs, modalityLabel, priceOf, releaseDay } from '../present';

const release = (id: string, overrides: Partial<ModelEntry> = {}) => makeSyncedModel(id, overrides);
const pricing = (inputPer1M: number | null, outputPer1M: number | null, isFreeTier = false) => ({
  inputPer1M,
  outputPer1M,
  isFreeTier,
  freeTierDetails: '',
});

describe('priceOf', () => {
  it('never calls an unknown price free', () => {
    expect(priceOf(release('a', { pricing: pricing(null, null) })).kind).toBe('none');
    expect(priceOf(release('a', { pricing: pricing(0, 0) })).kind).toBe('none');
    expect(priceOf(release('a', { pricing: pricing(Number.NaN, 1) })).kind).toBe('none');
  });

  it('is free only when the endpoint is', () => {
    expect(priceOf(release('a', { pricing: pricing(0, 0, true) })).kind).toBe('free');
    expect(priceOf(release('a', { pricing: pricing(1, 2, true) }))).toEqual({ kind: 'paid', input: 1, output: 2 });
  });
});

describe('labels', () => {
  it('reads a modality string as a sentence', () => {
    expect(modalityLabel('text+image+file->text')).toBe('Text, images and files in, text out');
    expect(modalityLabel('Text, Vision')).toBe('Text and Vision');
    expect(modalityLabel('')).toBeNull();
  });

  it('keeps a release on its calendar day', () => {
    const day = releaseDay(release('a', { releaseDate: '2026-12-01' }))!;
    expect([day.getFullYear(), day.getMonth(), day.getDate()]).toEqual([2026, 11, 1]);
    expect(releaseDay(release('a', { releaseDate: 'soon' }))).toBeNull();
  });

  it('counts back in the unit a person would use', () => {
    expect([0, 1, 5, 28, 90, 400].map(ago)).toEqual([
      'today',
      'yesterday',
      '5 days ago',
      '4 weeks ago',
      '3 months ago',
      'over a year ago',
    ]);
  });

  it('has no context label for a context nobody published', () => {
    const base = release('a');
    expect(contextLabel({ ...base, specs: { ...base.specs, contextWindowTokens: 0 } })).toBeNull();
  });
});

describe('knownSpecs', () => {
  it('does not present the padding of a synced release as fact', () => {
    const base = release('a', { stableId: 'openrouter:lab/a', origin: 'live' });
    const synced = {
      ...base,
      specs: { ...base.specs, architecture: 'Transformer', license: 'Commercial API', modality: 'text->text' },
    };
    expect(knownSpecs(synced)).toEqual([{ label: 'Works with', value: 'Text in, text out' }]);
    expect(isPadding('license', synced)).toBe(true);
    expect(isPadding('context', synced)).toBe(false);
  });

  it('shows what was written about a curated release', () => {
    const [curated] = withCuratedProvenance(INITIAL_MODELS);
    expect(knownSpecs(curated).map((spec) => spec.label)).toContain('Licence');
  });

  it('does not present padding as fact when a synced row came back from the database without origin', () => {
    const stored = makeSyncedModel('synced-lab-a', {
      specs: {
        parameters: 'Cloud Routed',
        architecture: 'Transformer',
        contextWindowTokens: 128000,
        contextWindowDisplay: '128k tokens',
        maxOutputTokens: 8192,
        reasoningCapability: 'Standard',
        modality: 'text->text',
        license: 'Commercial API',
      },
    });
    delete stored.stableId;
    delete stored.origin;

    expect(knownSpecs(stored)).toEqual([{ label: 'Works with', value: 'Text in, text out' }]);
    expect(isPadding('license', stored)).toBe(true);
    expect(isPadding('maxOutput', stored)).toBe(true);
    expect(isPadding('architecture', stored)).toBe(true);
  });
});

describe('orderReleases', () => {
  const cheap = release('cheap', { pricing: pricing(1, 2), releaseDate: '2026-01-01' });
  const dear = release('dear', { pricing: pricing(5, 20), releaseDate: '2026-02-01' });
  const unknown = release('unknown', { pricing: pricing(null, null), releaseDate: '2026-03-01' });
  const ids = (models: ModelEntry[]) => models.map((model) => model.id);

  it('puts a missing value last in both directions', () => {
    const all = [unknown, dear, cheap];
    expect(ids(orderReleases(all, { key: 'price', direction: 'asc' }))).toEqual(['cheap', 'dear', 'unknown']);
    expect(ids(orderReleases(all, { key: 'price', direction: 'desc' }))).toEqual(['dear', 'cheap', 'unknown']);
  });

  it('ranks by the index, then puts the releases that only have an Arena rating in their own order', () => {
    const scored = (id: string, benchmark: 'index' | 'arena' | 'gpqa', value: number) =>
      release(id, { scores: [{ benchmark, value }] });
    const all = [
      scored('gpqa-only', 'gpqa', 99),
      scored('arena-low', 'arena', 1400),
      scored('index-low', 'index', 150),
      scored('arena-high', 'arena', 1500),
      scored('index-high', 'index', 170),
    ];
    expect(ids(orderReleases(all, { key: 'score', direction: 'desc' }))).toEqual([
      'index-high',
      'index-low',
      'arena-high',
      'arena-low',
      'gpqa-only',
    ]);
  });

  it('turns round when the same order is chosen again', () => {
    const first = nextOrder({ key: 'date', direction: 'desc' }, 'price');
    expect(first).toEqual({ key: 'price', direction: 'asc' });
    expect(nextOrder(first, 'price').direction).toBe('desc');
  });
});
