import type { ModelEntry } from '../../types/model';
import { measurementValue } from '../measurements';
import type { BenchmarkKey } from '../types';

/**
 * Which benchmark columns are worth showing.
 *
 * A column in which not one figure is published anywhere is a lie — it
 * implies a reading the catalogue does not have. But the opposite is also
 * true: hiding a column because seven of forty-eight releases carry a
 * number hides the catalogue's own work, and "too few" was measured
 * against a slice a sort chose, not against the reader's question.
 *
 * The rule is computed on the reader's filtered list, with two bars:
 *
 *   - an absolute floor, because on a wide list a handful of sourced
 *     readings beside honest dashes is the actual state of the market
 *     and should not be swallowed by releases that publish none;
 *   - a quarter of the list, because a reader who has narrowed the list
 *     has already said what matters, and on a short list three figures
 *     is a bar the data cannot clear.
 *
 * A column clears either bar and appears. The dashes it then sits beside
 * are honest — each says "not published" — and every number on it is
 * sourced.
 */
export const MIN_PUBLISHED_VALUES = 3;

export function columnsWithValues(
  models: ModelEntry[],
  keys: BenchmarkKey[]
): BenchmarkKey[] {
  const total = models.length;
  return keys.filter((key) => {
    const withValue = models.filter(
      (model) => measurementValue(model.benchmarks[key]) !== undefined
    ).length;
    return withValue >= MIN_PUBLISHED_VALUES || withValue * 4 >= total;
  });
}

/** The benchmark columns the table can show. */
export const BENCHMARK_COLUMNS: { key: BenchmarkKey; label: string }[] = [
  { key: 'sweBench', label: 'SWE-bench' },
  { key: 'gpqaDiamond', label: 'GPQA Diamond' },
  { key: 'chatbotArenaElo', label: 'Arena Elo' },
  { key: 'tokensPerSecond', label: 'Speed' },
];

/**
 * A sentence naming the columns that were left out and why, so the reader
 * knows they are missing rather than absent. Columns with no figures yet
 * are told apart from columns published for only a few releases.
 */
export function hiddenColumnsNote(
  hidden: { key: BenchmarkKey; label: string }[],
  models: ModelEntry[]
): string | undefined {
  if (hidden.length === 0) return undefined;

  const total = models.length;
  const clauses = hidden.map(({ key, label }) => {
    const withValue = models.filter(
      (model) => measurementValue(model.benchmarks[key]) !== undefined
    ).length;
    if (withValue === 0) return `${label}: no published figures yet`;
    return `${label}: published for ${withValue} of ${total} releases`;
  });

  return `Hidden columns — ${clauses.join(' · ')}`;
}
