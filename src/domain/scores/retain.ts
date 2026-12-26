import type { FeedState, ScoreBenchmark, ScoreFile, ScoreReading } from './types';

/**
 * What tonight's results are allowed to change.
 *
 * Every benchmark is judged alone, because one going missing hardly moves the
 * total. A failed or much smaller result keeps the readings already
 * published, with the date they were last confirmed. A smaller result that
 * repeats is real: scores do get withdrawn.
 */

/** Tonight's readings for one benchmark, by OpenRouter id, or why there are none. */
export type FeedResult = Record<string, ScoreReading[]> | Error;

/** Below this share of the last accepted count, a result is held back. */
const SAFE_SHARE = 0.8;
/** How many runs in a row have to agree before a smaller result is believed. */
const RUNS_TO_BELIEVE = 3;
/** A benchmark seen for the first time has to bring at least this many. */
const FIRST_RUN_MINIMUM = 5;

export interface MergeOutcome {
  file: ScoreFile;
  /** One line for every benchmark that kept its old readings. */
  warnings: string[];
}

const countOf = (models: Record<string, ScoreReading[]>) => Object.values(models).flat().length;

function readingsFor(file: ScoreFile, benchmark: ScoreBenchmark): Record<string, ScoreReading[]> {
  return Object.fromEntries(
    Object.entries(file.models)
      .map(([id, readings]) => [id, readings.filter((reading) => reading.benchmark === benchmark)] as const)
      .filter(([, readings]) => readings.length > 0)
  );
}

export function mergeScores(
  previous: ScoreFile,
  tonight: Partial<Record<ScoreBenchmark, FeedResult>>,
  now: Date
): MergeOutcome {
  const warnings: string[] = [];
  const feeds: ScoreFile['feeds'] = {};
  const models: ScoreFile['models'] = {};
  const checkedAt = now.toISOString().slice(0, 10);

  for (const [benchmark, result] of Object.entries(tonight) as [ScoreBenchmark, FeedResult][]) {
    const before = previous.feeds[benchmark];
    const { state, isAccepted, warning } = judge(before, result, checkedAt);
    if (warning) warnings.push(`${benchmark}: ${warning}`);
    if (state) feeds[benchmark] = state;
    const kept = isAccepted && !(result instanceof Error) ? result : readingsFor(previous, benchmark);
    for (const [id, readings] of Object.entries(kept)) (models[id] ??= []).push(...readings);
  }

  return { file: { feeds, models }, warnings };
}

function judge(
  before: FeedState | undefined,
  result: FeedResult,
  checkedAt: string
): { state?: FeedState; isAccepted: boolean; warning?: string } {
  if (result instanceof Error) {
    return { state: before, isAccepted: false, warning: `could not be read (${result.message})` };
  }

  const count = countOf(result);
  if (!before) {
    return count >= FIRST_RUN_MINIMUM
      ? { state: { checkedAt, count }, isAccepted: true }
      : { isAccepted: false, warning: `first run brought only ${count} readings` };
  }
  if (count === 0) return { state: before, isAccepted: false, warning: 'brought no readings' };
  if (count >= before.count * SAFE_SHARE) return { state: { checkedAt, count }, isAccepted: true };

  // A second night only confirms the first if it says about the same thing.
  const agrees = before.held && Math.abs(before.held.count - count) <= before.held.count * 0.1;
  const runs = agrees ? before.held!.runs + 1 : 1;
  if (runs >= RUNS_TO_BELIEVE) return { state: { checkedAt, count }, isAccepted: true };
  return {
    state: { checkedAt: before.checkedAt, count: before.count, held: { count, runs } },
    isAccepted: false,
    warning: `fell from ${before.count} readings to ${count}, held back (run ${runs} of ${RUNS_TO_BELIEVE})`,
  };
}
