import { describe, expect, it } from 'vitest';
import { makeModel } from '../../../test/factories';
import {
  applyFilter,
  categoryFacets,
  creatorFacets,
  DEFAULT_FILTER,
  isNewRelease,
  matchesQuery,
  provenanceLabel,
  sortModels,
} from '../filter';

const NOW = new Date('2026-10-21T12:00:00.000Z');

const models = [
  makeModel('a', {
    creator: 'Alpha',
    name: 'Alpha One',
    releaseDate: '2026-10-01',
    categories: ['frontier', 'reasoning'],
    pricing: { inputPer1M: 3, outputPer1M: 6, isFreeTier: false, freeTierDetails: '' },
    benchmarks: { sweBench: 80, chatbotArenaElo: 1400 },
  }),
  makeModel('b', {
    creator: 'Beta',
    name: 'Beta Two',
    releaseDate: '2026-01-05',
    categories: ['open-weight'],
    pricing: { inputPer1M: 0, outputPer1M: 0, isFreeTier: true, freeTierDetails: 'Free tier' },
    benchmarks: { sweBench: 95, chatbotArenaElo: 1500 },
  }),
  makeModel('c', {
    creator: 'Alpha',
    name: 'Alpha Three',
    releaseDate: '2026-10-18',
    categories: ['coding'],
    pricing: { inputPer1M: 2, outputPer1M: 4, isFreeTier: false, freeTierDetails: '' },
    benchmarks: { sweBench: 60, chatbotArenaElo: 1200 },
  }),
];

const context = { savedIds: ['b'], now: NOW };

describe('isNewRelease', () => {
  it('counts a release as new for thirty days', () => {
    expect(isNewRelease('2026-10-01', NOW)).toBe(true);
    expect(isNewRelease('2026-09-01', NOW)).toBe(false);
  });
});

describe('matchesQuery', () => {
  it('matches on the name, the creator and the architecture', () => {
    expect(matchesQuery(models[0], 'alpha one')).toBe(true);
    expect(matchesQuery(models[0], 'alpha')).toBe(true);
    expect(matchesQuery(models[0], 'nothing here')).toBe(false);
  });

  it('matches everything for an empty query', () => {
    expect(matchesQuery(models[0], '   ')).toBe(true);
  });
});

describe('applyFilter', () => {
  it('returns everything with the default filter', () => {
    expect(applyFilter(models, DEFAULT_FILTER, context)).toHaveLength(3);
  });

  it('narrows by creator', () => {
    const result = applyFilter(models, { ...DEFAULT_FILTER, creator: 'Alpha' }, context);

    expect(result.map((m) => m.id)).toEqual(['c', 'a']);
  });

  it('narrows by category', () => {
    const result = applyFilter(models, { ...DEFAULT_FILTER, category: 'open-weight' }, context);

    expect(result.map((m) => m.id)).toEqual(['b']);
  });

  it('narrows to the releases the reader has saved', () => {
    const result = applyFilter(models, { ...DEFAULT_FILTER, category: 'saved' }, context);

    expect(result.map((m) => m.id)).toEqual(['b']);
  });

  it('narrows to the recent releases', () => {
    const result = applyFilter(models, { ...DEFAULT_FILTER, category: 'new' }, context);

    expect(result.map((m) => m.id)).toEqual(['c', 'a']);
  });

  it('narrows to the releases with free access', () => {
    const result = applyFilter(models, { ...DEFAULT_FILTER, category: 'free' }, context);

    expect(result.map((m) => m.id)).toEqual(['b']);
  });

  it('combines the query with the facets', () => {
    const result = applyFilter(models, { ...DEFAULT_FILTER, query: 'alpha' }, context);

    expect(result.map((m) => m.id)).toEqual(['c', 'a']);
  });

  it('narrows to releases that publish at least one benchmark', () => {
    const mixed = [
      makeModel('scored-gpqa', { benchmarks: { gpqaDiamond: 84.8 } }),
      makeModel('unscored'),
      makeModel('invalid-reading', { benchmarks: { sweBench: { value: Number.NaN } } }),
      makeModel('scored-speed', { benchmarks: { tokensPerSecond: 240 } }),
    ];

    const result = applyFilter(mixed, { ...DEFAULT_FILTER, category: 'measured' }, context);

    expect(result.map((m) => m.id)).toEqual(['scored-gpqa', 'scored-speed']);
  });
});

describe('sortModels', () => {
  it('sorts by launch date, newest first', () => {
    expect(sortModels(models, 'latest').map((m) => m.id)).toEqual(['c', 'a', 'b']);
  });

  it('sorts by benchmark, highest first', () => {
    expect(sortModels(models, 'sweBench').map((m) => m.id)).toEqual(['b', 'a', 'c']);
  });

  it('sorts by gpqaDiamond descending with unpublished releases last', () => {
    const gpqaModels = [
      makeModel('low', { benchmarks: { gpqaDiamond: 71.5 } }),
      makeModel('unpublished'),
      makeModel('high', { benchmarks: { gpqaDiamond: 86.4 } }),
      makeModel('zero', { benchmarks: { gpqaDiamond: 0 } }),
    ];

    expect(sortModels(gpqaModels, 'gpqaDiamond').map((m) => m.id)).toEqual(['high', 'low', 'zero', 'unpublished']);
  });

  it('sorts by price, lowest first', () => {
    expect(sortModels(models, 'price').map((m) => m.id)).toEqual(['b', 'c', 'a']);
  });
});

describe('creatorFacets', () => {
  it('counts the releases per lab, most first', () => {
    const facets = creatorFacets(models);

    expect(facets[0]).toMatchObject({ creator: 'Alpha', count: 2 });
    expect(facets[1]).toMatchObject({ creator: 'Beta', count: 1 });
  });
});

describe('categoryFacets', () => {
  it('counts what each facet would show', () => {
    const facets = categoryFacets(models, context);
    const byCategory = Object.fromEntries(facets.map((f) => [f.category, f.count]));

    expect(byCategory.all).toBe(3);
    expect(byCategory.new).toBe(2);
    expect(byCategory.saved).toBe(1);
    expect(byCategory.measured).toBe(3);
    expect(byCategory['open-weight']).toBe(1);
    expect(byCategory.free).toBe(1);
  });

  it('places measured right after saved and counts only models with published benchmarks', () => {
    const mixed = [makeModel('with-gpqa', { benchmarks: { gpqaDiamond: 80.1 } }), makeModel('without-benchmarks')];
    const facets = categoryFacets(mixed, context);

    expect(facets.map((f) => f.category).slice(0, 4)).toEqual(['all', 'new', 'saved', 'measured']);
    const measuredFacet = facets.find((f) => f.category === 'measured');
    expect(measuredFacet?.count).toBe(1);
  });
});

describe('provenanceLabel', () => {
  it('names where a reading came from', () => {
    expect(provenanceLabel(models[0])).toBe('Curated');
  });
});

describe('matchesQuery on a synced release', () => {
  const synced = makeModel('synced-openai-gpt-5-6-sol', {
    name: 'GPT-5.6 Sol',
    stableId: 'openrouter:openai/gpt-5.6-sol',
    specs: { ...makeModel('x').specs, architecture: 'Transformer', license: 'Commercial API' },
  });

  it('finds words typed without the hyphen', () => {
    expect(matchesQuery(synced, 'gpt 5.6')).toBe(true);
    expect(matchesQuery(synced, 'gpt 5.7')).toBe(false);
  });

  it('does not match the padding a sync writes', () => {
    expect(matchesQuery(synced, 'transformer')).toBe(false);
    expect(matchesQuery(synced, 'commercial')).toBe(false);
  });
});
