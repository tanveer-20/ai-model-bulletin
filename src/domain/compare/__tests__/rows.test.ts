import { describe, expect, it } from 'vitest';
import { buildCells, buildCompareRows, groupRows, pickWinner } from '../rows';
import { makeModel } from '../../../test/factories';

const models = [
  makeModel('a', {
    creator: 'Alpha',
    benchmarks: {
      sweBench: { value: 80, label: 'SWE-bench Verified' },
      math500: 90,
      chatbotArenaElo: 1400,
    },
    pricing: { inputPer1M: 1, outputPer1M: 2, isFreeTier: false, freeTierDetails: '' },
  }),
  makeModel('b', {
    creator: 'Beta',
    benchmarks: {
      sweBench: { value: 90, label: 'SWE-bench Verified' },
      math500: 70,
      chatbotArenaElo: 1500,
    },
    pricing: { inputPer1M: 3, outputPer1M: 4, isFreeTier: false, freeTierDetails: '' },
  }),
  makeModel('c', {
    creator: 'Gamma',
    benchmarks: { sweBench: { value: 60, label: 'SWE-bench Verified' } },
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
    const cells = buildCells(row('sweBenchVerified'), models);

    expect(cells.map((cell) => cell.winner)).toEqual([false, true, false]);
    expect(cells[1].text).toBe('90');
  });

  it('keeps the two SWE-bench variants in separate rows', () => {
    // SWE-bench Verified and SWE-bench Pro are different benchmarks. A model
    // measured on one of them has no number in the row for the other, and a
    // score with no stated variant has no number in either.
    const withoutAVariant = makeModel('d', { benchmarks: { sweBench: 70 } });
    const pro = makeModel('e', {
      benchmarks: { sweBench: { value: 64.6, label: 'SWE-bench Pro' } },
    });

    const verified = buildCells(row('sweBenchVerified'), [...models, withoutAVariant, pro]);
    const proRow = buildCells(row('sweBenchPro'), [...models, withoutAVariant, pro]);

    expect(verified[3].text).toBe('—');
    expect(verified[4].text).toBe('—');
    expect(proRow[3].text).toBe('—');
    expect(proRow[4].text).toBe('64.6');
    expect(proRow[0].text).toBe('—');
  });

  it('matches effort-tiered SWE-bench Verified and Pro labels via prefix while keeping unlabelled excluded', () => {
    const verifiedHigh = makeModel('vh', {
      benchmarks: { sweBench: { value: 79.3, label: 'SWE-bench Verified (high)' } },
    });
    const proXhigh = makeModel('px', {
      benchmarks: { sweBench: { value: 68.4, label: 'SWE-bench Pro (xhigh)' } },
    });
    const unlabelled = makeModel('u', {
      benchmarks: { sweBench: 74.0 },
    });

    const verified = buildCells(row('sweBenchVerified'), [verifiedHigh, proXhigh, unlabelled]);
    const proRow = buildCells(row('sweBenchPro'), [verifiedHigh, proXhigh, unlabelled]);

    expect(verified.map((c) => c.text)).toEqual(['79.3', '—', '—']);
    expect(proRow.map((c) => c.text)).toEqual(['—', '68.4', '—']);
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
    const cells = buildCells(row('sweBenchVerified'), models);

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

describe('what may be called best', () => {
  const winners = (key: string, pair: ReturnType<typeof makeModel>[]) =>
    buildCells(
      buildCompareRows().find((row) => row.key === key)!,
      pair
    ).map((cell) => cell.winner);
  const gpqa = (id: string, value: number, label: string) =>
    makeModel(id, { benchmarks: { gpqaDiamond: { value, label, source: 'Test Lab' } } });

  it('names no winner between scores taken at different settings', () => {
    const max = gpqa('a', 96.5, 'GPQA Diamond (max)');
    expect(winners('gpqa', [max, gpqa('b', 93.6, 'GPQA Diamond (xhigh)')])).toEqual([false, false]);
    expect(winners('gpqa', [max, gpqa('b', 93.6, 'GPQA Diamond (max)')])).toEqual([true, false]);
  });

  it('calls two context windows that read the same a tie', () => {
    const sized = (id: string, contextWindowTokens: number) =>
      makeModel(id, { specs: { ...makeModel(id).specs, contextWindowTokens } });
    expect(winners('context', [sized('a', 1_000_000), sized('b', 1_048_576)])).toEqual([false, false]);
  });
});
