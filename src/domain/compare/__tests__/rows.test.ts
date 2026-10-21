import { describe, expect, it } from 'vitest';
import { buildCells, buildCompareRows, groupRows, pickWinner } from '../rows';
import { makeModel } from '../../../test/factories';

const models = [
  makeModel('a', {
    creator: 'Alpha',
    benchmarks: { sweBench: 80, math500: 90, chatbotArenaElo: 1400 },
    pricing: { inputPer1M: 1, outputPer1M: 2, isFreeTier: false, freeTierDetails: '' },
  }),
  makeModel('b', {
    creator: 'Beta',
    benchmarks: { sweBench: 90, math500: 70, chatbotArenaElo: 1500 },
    pricing: { inputPer1M: 3, outputPer1M: 4, isFreeTier: false, freeTierDetails: '' },
  }),
  makeModel('c', {
    creator: 'Gamma',
    benchmarks: { sweBench: 60 },
    pricing: { inputPer1M: 0.5, outputPer1M: 1, isFreeTier: true, freeTierDetails: 'Free tier' },
  }),
];

describe('pickWinner', () => {
  it('picks the highest value', () => {
    expect(pickWinner([10, 20, 15])).toBe(1);
  });

  it('picks the lowest value when a lower one is better', () => {
    expect(pickWinner([10, 20, 15], false)).toBe(0);
  });

  it('does not crown a model that has no measurement', () => {
    expect(pickWinner([null, 20, 15])).toBe(1);
  });

  it('does not crown anybody in a tie', () => {
    expect(pickWinner([20, 20, 15])).toBeNull();
  });

  it('needs more than one known value', () => {
    expect(pickWinner([20, null, null])).toBeNull();
    expect(pickWinner([null, null])).toBeNull();
  });
});

describe('buildCompareRows', () => {
  it('groups the rows in a readable order', () => {
    const groups = groupRows(buildCompareRows()).map((group) => group.group);

    expect(groups).toEqual(['Overview', 'Price', 'Capability', 'Benchmarks', 'Use']);
  });
});

describe('buildCells', () => {
  const row = (key: string) => buildCompareRows().find((r) => r.key === key)!;

  it('marks the winner of a benchmark row', () => {
    const cells = buildCells(row('sweBench'), models);

    expect(cells.map((cell) => cell.winner)).toEqual([false, true, false]);
    expect(cells[1].text).toBe('90');
  });

  it('shows an unknown value as a dash and never as a winner', () => {
    const cells = buildCells(row('gpqa'), models);

    expect(cells.map((cell) => cell.text)).toEqual(['—', '—', '—']);
    expect(cells.every((cell) => !cell.winner)).toBe(true);
    expect(cells.every((cell) => !cell.known)).toBe(true);
  });

  it('crowns the cheapest model on a price row', () => {
    const cells = buildCells(row('priceIn'), models);

    expect(cells.map((cell) => cell.winner)).toEqual([false, false, true]);
  });

  it('scales a bar against the best value in the row, not a fixed maximum', () => {
    const cells = buildCells(row('sweBench'), models);

    // The best score fills the bar; the others are in proportion to it.
    expect(cells[1].fill).toBe(1);
    expect(cells[0].fill).toBeCloseTo(80 / 90, 5);
    expect(cells[2].fill).toBeCloseTo(60 / 90, 5);
  });

  it('leaves a bar empty when the value is unknown', () => {
    const cells = buildCells(row('gpqa'), models);

    expect(cells.every((cell) => cell.fill === null)).toBe(true);
  });

  it('reads the free tier note', () => {
    const cells = buildCells(row('free'), models);

    expect(cells[2].text).toBe('Free tier');
    expect(cells[0].text).toBe('—');
  });

  it('writes a price as money', () => {
    const cells = buildCells(row('priceIn'), models);

    expect(cells.map((cell) => cell.text)).toEqual(['$1', '$3', '$0.50']);
  });

  it('writes a context window in a readable form', () => {
    const withContext = [
      makeModel('a', { specs: { ...makeModel('a').specs, contextWindowTokens: 1_000_000 } }),
      makeModel('b', { specs: { ...makeModel('b').specs, contextWindowTokens: 200_000 } }),
    ];

    const cells = buildCells(row('context'), withContext);

    expect(cells.map((cell) => cell.text)).toEqual(['1M', '200k']);
  });
});
