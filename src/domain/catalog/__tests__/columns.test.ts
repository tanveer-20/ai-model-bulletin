import { describe, expect, it } from 'vitest';
import {
  BENCHMARK_COLUMNS,
  MIN_PUBLISHED_VALUES,
  columnsWithValues,
  hiddenColumnsNote
} from '../columns';
import { makeModel } from '../../../test/factories';

const keys = BENCHMARK_COLUMNS.map((column) => column.key);

describe('columnsWithValues', () => {
  it('drops a column in which nothing is published anywhere', () => {
    const models = [makeModel('a'), makeModel('b'), makeModel('c')];

    expect(columnsWithValues(models, keys)).toEqual([]);
  });

  it('keeps a column once the floor of published values is reached', () => {
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      makeModel('b', { benchmarks: { sweBench: 70 } }),
      makeModel('c', { benchmarks: { sweBench: 80 } }),
      ...Array.from({ length: 20 }, (_, index) => makeModel(`m${index}`)),
    ];

    expect(columnsWithValues(models, keys)).toEqual(['sweBench']);
  });

  it('drops a column published for fewer than the floor of releases', () => {
    // One score in a list of dashes is a curiosity, not a column.
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      ...Array.from({ length: 35 }, (_, index) => makeModel(`m${index}`)),
    ];

    expect(columnsWithValues(models, keys)).toEqual([]);
  });

  it('is computed for the reader’s filtered list, wherever rows sit', () => {
    // The two extra values sit far down the list, past anything a sort or
    // a scroll batch would have put on screen; the column still shows.
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      ...Array.from({ length: 30 }, (_, index) => makeModel(`m${index}`)),
      makeModel('late-1', { benchmarks: { sweBench: 72 } }),
      makeModel('late-2', { benchmarks: { sweBench: 81 } }),
    ];

    expect(columnsWithValues(models, keys)).toEqual(['sweBench']);
  });

  it('shows a column on a narrowed list even below the floor', () => {
    // The reader who narrows to seven releases of which two are measured
    // has already said what matters; the column must not vanish.
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      makeModel('b', { benchmarks: { sweBench: 70 } }),
      ...Array.from({ length: 5 }, (_, index) => makeModel(`m${index}`)),
    ];

    expect(columnsWithValues(models, keys)).toEqual(['sweBench']);
  });

  it('keeps exactly the floor, no fewer, on a wide list', () => {
    expect(MIN_PUBLISHED_VALUES).toBe(3);

    // Two values in twelve rows clear neither bar: 2 < 3 and 2×4 = 8 < 12.
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      makeModel('b', { benchmarks: { sweBench: 70 } }),
      ...Array.from({ length: 10 }, (_, index) => makeModel(`m${index}`)),
    ];

    expect(columnsWithValues(models, keys)).toEqual([]);
  });

  it('includes gpqaDiamond when at least three releases publish it and omits it when none do', () => {
    const withGpqa = [
      makeModel('a', { benchmarks: { gpqaDiamond: 86.4 } }),
      makeModel('b', { benchmarks: { gpqaDiamond: 84.8 } }),
      makeModel('c', { benchmarks: { gpqaDiamond: 71.5 } }),
      ...Array.from({ length: 15 }, (_, index) => makeModel(`m${index}`)),
    ];

    expect(columnsWithValues(withGpqa, keys)).toEqual(['gpqaDiamond']);

    const withoutGpqa = Array.from({ length: 18 }, (_, index) => makeModel(`n${index}`));
    expect(columnsWithValues(withoutGpqa, keys)).toEqual([]);
  });
});

describe('hiddenColumnsNote', () => {
  it('says nothing when nothing was hidden', () => {
    expect(hiddenColumnsNote([], [makeModel('a')])).toBeUndefined();
  });

  it('names a hidden column that has no figures yet', () => {
    const note = hiddenColumnsNote(
      [{ key: 'chatbotArenaElo', label: 'Arena Elo' }],
      [makeModel('a'), makeModel('b'), makeModel('c')]
    );

    expect(note).toBe('Hidden columns — Arena Elo: no published figures yet');
  });

  it('counts the releases a hidden column is published for', () => {
    const models = [
      makeModel('a', { benchmarks: { tokensPerSecond: 240 } }),
      ...Array.from({ length: 47 }, (_, index) => makeModel(`m${index}`)),
    ];

    const note = hiddenColumnsNote(
      [{ key: 'tokensPerSecond', label: 'Speed' }],
      models
    );

    expect(note).toBe('Hidden columns — Speed: published for 1 of 48 releases');
  });
});
