import { parseCsvRecords } from '../ingest/csv';
import type { ScoreBenchmark, ScoreReading } from './types';

/** A result as its source wrote it, before anyone knows which release it is. */
export interface RawResult extends Omit<ScoreReading, 'setting'> {
  /** The model's name exactly as published, setting included. */
  name: string;
  /** How many people voted, for a rating. */
  votes?: number;
}

/** Where each Epoch benchmark sits in the archive. */
export const EPOCH_FILES: Record<Exclude<ScoreBenchmark, 'arena'>, string> = {
  index: 'eci_scores.csv',
  gpqa: 'gpqa_diamond.csv',
  frontierMath: 'frontiermath_tiers_1_3_v2.csv',
  simpleQa: 'simpleqa_verified.csv',
  aime: 'otis_mock_aime_2024_2025.csv',
  sweBench: 'swe_bench_verified.csv',
};

const round = (value: number, digits: number) => Number(value.toFixed(digits));
const number = (text: string | undefined) => (text?.trim() ? Number(text) : NaN);
const day = (text: string | undefined) => /^\d{4}-\d{2}-\d{2}/.exec(text ?? '')?.[0];

function requireColumns(records: Record<string, string>[], columns: string[]) {
  const missing = columns.filter((column) => !records[0] || !(column in records[0]));
  if (missing.length > 0) throw new Error(`missing column ${missing.join(', ')}`);
}

/** The Capabilities Index: one overall figure per model, with its range. It publishes no test date. */
export function parseIndex(csv: string): RawResult[] {
  const records = parseCsvRecords(csv);
  requireColumns(records, ['model', 'eci', 'eci_ci_low', 'eci_ci_high']);
  return records.flatMap((row) => {
    const [value, low, high] = [number(row.eci), number(row.eci_ci_low), number(row.eci_ci_high)];
    if (!row.model || !Number.isFinite(value)) return [];
    const range = Number.isFinite(low + high) ? { low: round(low, 1), high: round(high, 1) } : {};
    return [{ name: row.model, benchmark: 'index' as const, value: round(value, 1), ...range }];
  });
}

/** One of Epoch's own runs. The range is 1.96 published standard errors either side. */
export function parseEpochRuns(csv: string, benchmark: ScoreBenchmark): RawResult[] {
  const records = parseCsvRecords(csv);
  requireColumns(records, ['model_version', 'mean_score', 'stderr', 'started_at']);
  return records.flatMap((row) => {
    const score = number(row.mean_score);
    if (!row.model_version || !(score >= 0 && score <= 1)) return [];
    const margin = 1.96 * number(row.stderr);
    const range = Number.isFinite(margin)
      ? { low: round(Math.max(0, score - margin) * 100, 1), high: round(Math.min(1, score + margin) * 100, 1) }
      : {};
    const measuredAt = day(row.started_at);
    return [
      {
        name: row.model_version,
        benchmark,
        value: round(score * 100, 1),
        ...range,
        ...(measuredAt && { measuredAt }),
      },
    ];
  });
}

export interface ArenaRow {
  model_name: string;
  category: string;
  rating: number;
  rating_lower: number;
  rating_upper: number;
  vote_count: number | bigint;
  leaderboard_publish_date: string;
}

/** LMArena's overall text ratings. The other categories are slices of the same votes. */
export function parseArena(rows: ArenaRow[]): RawResult[] {
  return rows.flatMap((row) => {
    if (row.category !== 'overall' || !row.model_name || !Number.isFinite(row.rating)) return [];
    const range = Number.isFinite(row.rating_lower + row.rating_upper)
      ? { low: Math.round(row.rating_lower), high: Math.round(row.rating_upper) }
      : {};
    const measuredAt = day(row.leaderboard_publish_date);
    return [
      {
        name: row.model_name,
        benchmark: 'arena' as const,
        value: Math.round(row.rating),
        ...range,
        ...(measuredAt && { measuredAt }),
        votes: Number(row.vote_count) || 0,
      },
    ];
  });
}
