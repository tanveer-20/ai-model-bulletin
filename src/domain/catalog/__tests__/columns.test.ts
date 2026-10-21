import { describe, expect, it } from 'vitest';
import {
  BENCHMARK_COLUMNS,
  columnsWithValues,
  hiddenColumnsNote
} from '../columns';
import { makeModel } from '../../../test/factories';

const keys = BENCHMARK_COLUMNS.map((column) => column.key);

describe('columnsWithValues', () => {
  it('drops a column in which nothing is published', () => {
    const models = [makeModel('a'), makeModel('b')];

    expect(columnsWithValues(models, keys)).toEqual([]);
  });

  it('keeps a column as soon as it is a column of data', () => {
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      makeModel('b', { benchmarks: { sweBench: 70 } }),
      makeModel('c', { benchmarks: { sweBench: 80 } }),
      makeModel('d'),
    ];

    expect(columnsWithValues(models, keys)).toEqual(['sweBench']);
  });

  it('drops a column that is one curiosity in a list of dashes', () => {
    // One score in thirty-six rows is not a column of data.
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      ...Array.from({ length: 35 }, (_, index) => makeModel(`m${index}`)),
    ];

    expect(columnsWithValues(models, keys)).toEqual([]);
  });

  it('is computed for the rows on screen, not for the whole catalogue', () => {
    const models = [
      makeModel('a', { benchmarks: { sweBench: 64.6 } }),
      makeModel('b', { benchmarks: { math500: 90 } }),
    ];

    // Only the first row is on screen; the second row's MATH-500 is not a
    // column of the table.
    expect(columnsWithValues([models[0]], keys)).toEqual(['sweBench']);
  });
});

describe('hiddenColumnsNote', () => {
  it('says nothing when nothing was hidden', () => {
    expect(hiddenColumnsNote([])).toBeUndefined();
  });

  it('names one hidden column', () => {
    expect(hiddenColumnsNote([{ key: 'sweBench', label: 'SWE-bench' }])).toContain(
      'SWE-bench hidden'
    );
  });

  it('names several hidden columns', () => {
    const note = hiddenColumnsNote([
      { key: 'sweBench', label: 'SWE-bench' },
      { key: 'chatbotArenaElo', label: 'Arena Elo' },
    ]);

    expect(note).toContain('SWE-bench and Arena Elo');
  });
});
