import { describe, expect, it } from 'vitest';
import { makeModel } from '../../../test/factories';
import type { ScoreReading } from '../../scores/types';
import { buildScoreRows } from '../scoreRows';

const release = (id: string, ...scores: ScoreReading[]) => makeModel(id, { scores });
const gpqa = (value: number, setting?: string, margin?: number): ScoreReading => ({
  benchmark: 'gpqa',
  value,
  ...(setting && { setting }),
  ...(margin && { low: value - margin, high: value + margin }),
});
const row = (...models: ReturnType<typeof release>[]) => buildScoreRows(models).rows[0];
const best = (...models: ReturnType<typeof release>[]) => row(...models).cells.map((cell) => cell?.isBest ?? null);

describe('buildScoreRows', () => {
  it('compares at the highest effort the releases share, and keeps the rest in sight', () => {
    const { cells } = row(
      release('a', gpqa(80, 'max'), gpqa(90, 'high'), gpqa(70, 'low')),
      release('b', gpqa(85, 'high'), gpqa(60, 'low'))
    );
    expect(cells.map((cell) => [cell?.line.value, cell?.line.setting])).toEqual([
      [90, 'high'],
      [85, 'high'],
    ]);
    expect(cells[0]?.others.map((line) => line.value)).toEqual([80, 70]);
    expect(cells.map((cell) => cell?.isBest)).toEqual([true, false]);
  });

  it('names nobody best when the settings differ', () => {
    expect(best(release('a', gpqa(96, 'max')), release('b', gpqa(70, 'xhigh')))).toEqual([false, false]);
  });

  it('calls overlapping ranges a tie', () => {
    expect(best(release('a', gpqa(90, 'max', 4)), release('b', gpqa(85, 'max', 4)))).toEqual([false, false]);
    expect(best(release('a', gpqa(90, 'max', 2)), release('b', gpqa(85, 'max', 2)))).toEqual([true, false]);
  });

  it('gives no title to the only release with a score', () => {
    expect(best(release('a', gpqa(90, 'max')), release('b'))).toEqual([false, null]);
  });

  it('compares the overall ratings whatever the effort', () => {
    const arena = (value: number, setting: string): ScoreReading => ({ benchmark: 'arena', value, setting });
    expect(best(release('a', arena(1500, 'max')), release('b', arena(1450, 'high')))).toEqual([true, false]);
  });

  it("does not compare a lab's own figure with an independent one", () => {
    const reported = makeModel('b', { benchmarks: { gpqaDiamond: { value: 99, label: 'GPQA Diamond', source: 'B' } } });
    const { rows, missing } = buildScoreRows([release('a', gpqa(90)), reported]);
    expect(rows.map(({ id }) => id)).toEqual(['gpqa', 'reported:GPQA Diamond']);
    expect(rows.flatMap(({ cells }) => cells).some((cell) => cell?.isBest)).toBe(false);
    expect(missing).toContain('Capabilities Index');
  });
});
