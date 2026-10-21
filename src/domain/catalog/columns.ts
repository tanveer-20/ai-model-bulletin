import type { ModelEntry } from '../../types/model';
import { measurementValue } from '../measurements';
import type { BenchmarkKey } from '../types';

/**
 * Which benchmark columns are worth showing.
 *
 * A column in which every row is a dash says nothing except that the
 * benchmark was not published — which the dash already says, on every row.
 * Four such columns turn a table into a wall of dashes.
 *
 * The rule is computed for the rows on screen, so a column appears as soon
 * as the reader narrows the list to releases that have a value for it.
 *
 * A column is kept when at least a quarter of the rows carry a value. One
 * score in thirty-six rows is not a column of data; it is a curiosity, and
 * the reader can find it by narrowing the list.
 */
export function columnsWithValues(
  models: ModelEntry[],
  keys: BenchmarkKey[]
): BenchmarkKey[] {
  if (models.length === 0) return [];

  return keys.filter((key) => {
    const withValue = models.filter(
      (model) => measurementValue(model.benchmarks[key]) !== undefined
    ).length;
    return withValue * 4 >= models.length;
  });
}

/** The benchmark columns the table can show. */
export const BENCHMARK_COLUMNS: { key: BenchmarkKey; label: string }[] = [
  { key: 'sweBench', label: 'SWE-bench' },
  { key: 'chatbotArenaElo', label: 'Arena Elo' },
  { key: 'tokensPerSecond', label: 'Speed' },
];

/**
 * A sentence naming the columns that were left out, so the reader knows
 * they are missing rather than absent.
 */
export function hiddenColumnsNote(
  hidden: { key: BenchmarkKey; label: string }[]
): string | undefined {
  if (hidden.length === 0) return undefined;

  const names = hidden.map((column) => column.label);
  const list =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;

  return `${list} hidden — published for too few of the releases in this view`;
}
