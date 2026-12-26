import { describe, expect, it } from 'vitest';
import { parseArena, parseEpochRuns, parseIndex } from '../sources';

describe('parseIndex', () => {
  it('reads the figure and its range, and leaves the release date alone', () => {
    const csv =
      'Model,Display name,eci,eci_ci_low,eci_ci_high,date\nClaude Opus 5.6,Claude Opus 5.6,174.7,169.98,180.18,2026-12-21\nUnscored,Unscored,,,,2026-12-01\n';
    expect(parseIndex(csv)).toEqual([
      { name: 'Claude Opus 5.6', benchmark: 'index', value: 174.7, low: 170, high: 180.2 },
    ]);
  });

  it('fails when a column it needs has gone', () => {
    expect(() => parseIndex('Model,score\nA,1\n')).toThrow(/missing column eci/);
  });
});

describe('parseEpochRuns', () => {
  const header = 'Model version,mean_score,Release date,stderr,Started at\n';

  it('writes a share as a percentage with its margin, dated by the run', () => {
    expect(parseEpochRuns(`${header}gpt-5.5_low,0.8505,2026-04-23,0.0200,2026-04-24T10:00:00.000Z\n`, 'gpqa')).toEqual([
      { name: 'gpt-5.5_low', benchmark: 'gpqa', value: 85, low: 81.1, high: 89, measuredAt: '2026-04-24' },
    ]);
  });

  it('does not pass a release date off as a test date', () => {
    const [run] = parseEpochRuns(`${header}gpt-5.5_low,0.85,2026-04-23,,\n`, 'gpqa');
    expect(run).toEqual({ name: 'gpt-5.5_low', benchmark: 'gpqa', value: 85 });
  });

  it('skips a score that is not a share', () => {
    expect(parseEpochRuns(`${header}a,,2026-04-23,,\nb,85,2026-04-23,,\n`, 'gpqa')).toEqual([]);
  });
});

describe('parseArena', () => {
  const row = {
    model_name: 'Kimi K3 (Max)',
    category: 'overall',
    rating: 1488.4,
    rating_lower: 1480.2,
    rating_upper: 1496.6,
    vote_count: 5330n,
    leaderboard_publish_date: '2026-12-24',
  };

  it('keeps the overall rating and leaves the slices', () => {
    expect(parseArena([row, { ...row, category: 'coding', rating: 1600 }])).toEqual([
      {
        name: 'Kimi K3 (Max)',
        benchmark: 'arena',
        value: 1488,
        low: 1480,
        high: 1497,
        measuredAt: '2026-12-24',
        votes: 5330,
      },
    ]);
  });
});
