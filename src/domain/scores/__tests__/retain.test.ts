import { describe, expect, it } from 'vitest';
import { mergeScores, type FeedResult } from '../retain';
import type { ScoreBenchmark, ScoreFile, ScoreReading } from '../types';

const EMPTY: ScoreFile = { feeds: {}, models: {} };
const night = (day: number) => new Date(`2026-12-${String(day).padStart(2, '0')}T00:10:00Z`);

const readings = (benchmark: ScoreBenchmark, count: number, value = 50): Record<string, ScoreReading[]> =>
  Object.fromEntries(Array.from({ length: count }, (_, index) => [`lab/model-${index}`, [{ benchmark, value }]]));

const countOf = (file: ScoreFile, benchmark: ScoreBenchmark) =>
  Object.values(file.models)
    .flat()
    .filter((reading) => reading.benchmark === benchmark).length;

const ALL: ScoreBenchmark[] = ['index', 'arena', 'gpqa'];
const full = () => Object.fromEntries(ALL.map((id) => [id, readings(id, 20)])) as Record<ScoreBenchmark, FeedResult>;

describe('mergeScores', () => {
  const before = mergeScores(EMPTY, full(), night(1)).file;

  it('takes a healthy night whole', () => {
    const { file, warnings } = mergeScores(before, { ...full(), index: readings('index', 21, 60) }, night(2));
    expect(warnings).toEqual([]);
    expect(file.feeds.index).toEqual({ checkedAt: '2026-12-02', count: 21 });
    expect(file.models['lab/model-0']).toContainEqual({ benchmark: 'index', value: 60 });
  });

  it.each(ALL)('keeps the last readings when only %s fails, and changes nothing else', (failing) => {
    const { file, warnings } = mergeScores(before, { ...full(), [failing]: new Error('answered 503') }, night(2));
    expect(warnings).toHaveLength(1);
    for (const id of ALL) {
      expect(countOf(file, id)).toBe(20);
      expect(file.feeds[id]?.checkedAt).toBe(id === failing ? '2026-12-01' : '2026-12-02');
    }
  });

  it('holds back a benchmark that shrank until three nights agree', () => {
    let file = before;
    const seen: number[] = [];
    for (const day of [2, 3, 4]) {
      file = mergeScores(file, { ...full(), gpqa: readings('gpqa', 10) }, night(day)).file;
      seen.push(countOf(file, 'gpqa'));
    }
    expect(seen).toEqual([20, 20, 10]);
    expect(file.feeds.gpqa).toEqual({ checkedAt: '2026-12-04', count: 10 });
  });

  it('starts counting again when the smaller result keeps changing or recovers', () => {
    let file = mergeScores(before, { ...full(), gpqa: readings('gpqa', 14) }, night(2)).file;
    file = mergeScores(file, { ...full(), gpqa: readings('gpqa', 3) }, night(3)).file;
    expect(file.feeds.gpqa?.held).toEqual({ count: 3, runs: 1 });
    file = mergeScores(file, full(), night(4)).file;
    expect(file.feeds.gpqa?.held).toBeUndefined();
  });

  it('never accepts an empty result, however often it comes', () => {
    let file = before;
    for (const day of [2, 3, 4, 5, 6]) file = mergeScores(file, { ...full(), arena: {} }, night(day)).file;
    expect(countOf(file, 'arena')).toBe(20);
  });

  it('does not start a benchmark from a handful of readings', () => {
    const { file, warnings } = mergeScores(EMPTY, { index: readings('index', 2) }, night(1));
    expect(file).toEqual(EMPTY);
    expect(warnings).toHaveLength(1);
  });
});
