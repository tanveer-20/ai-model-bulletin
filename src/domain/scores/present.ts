import type { ModelEntry } from '../../types/model';
import { shortDate } from '../catalog/present';
import { measurementValue } from '../measurements';
import type { BenchmarkKey } from '../types';
import { BENCHMARKS, type ScoreBenchmark } from './types';

/**
 * How a release's scores are read.
 *
 * Two kinds stand side by side and are never mixed: results collected from an
 * independent source, and figures a lab reported about its own model.
 */

/** One result at one setting. */
export interface ScoreLine {
  value: number;
  /** The number as written, with its unit. */
  text: string;
  low?: number;
  high?: number;
  /** The effort it was tested at, when the source says. */
  setting?: string;
  /** ISO date, and whether that is when it was measured or only when we read it. */
  date?: string;
  isMeasuredDate: boolean;
}

export interface ScoreGroup {
  id: ScoreBenchmark | `reported:${string}`;
  name: string;
  isPercent: boolean;
  /** Who published it. Absent when the reader typed it in. */
  source?: string;
  href?: string;
  /** Highest first. */
  lines: ScoreLine[];
}

/** Sources the nightly collection replaced. Copies of their results still sit in stored releases. */
const COLLECTED = new Set(['Epoch AI', 'LMArena', 'SWE-bench', 'OpenRouter']);

const REPORTED: { key: BenchmarkKey; name: string; unit: string }[] = [
  { key: 'gpqaDiamond', name: 'GPQA Diamond', unit: '%' },
  { key: 'sweBench', name: 'SWE-bench', unit: '%' },
  { key: 'mmluPro', name: 'MMLU-Pro', unit: '%' },
  { key: 'math500', name: 'MATH-500', unit: '%' },
  { key: 'humanEval', name: 'HumanEval', unit: '%' },
  { key: 'chatbotArenaElo', name: 'Arena rating', unit: '' },
  { key: 'tokensPerSecond', name: 'Output speed', unit: ' tokens/s' },
];

export function scoreGroups(model: ModelEntry): ScoreGroup[] {
  const collected = BENCHMARKS.flatMap(({ id, name, isPercent, source, url }): ScoreGroup[] => {
    const lines = (model.scores ?? [])
      .filter((reading) => reading.benchmark === id)
      .map(({ value, low, high, setting, measuredAt, checkedAt }) => ({
        value,
        // The index's range is several points wide, so a decimal would claim too much.
        text: isPercent ? `${value}%` : String(Math.round(value)),
        low,
        high,
        setting,
        date: measuredAt ?? checkedAt,
        isMeasuredDate: Boolean(measuredAt),
      }))
      .sort((a, b) => b.value - a.value);
    return lines.length > 0 ? [{ id, name, isPercent, source, href: url, lines }] : [];
  });

  const reported = REPORTED.flatMap(({ key, name, unit }): ScoreGroup[] => {
    const reading = model.benchmarks[key];
    const value = measurementValue(reading);
    if (!reading || value === undefined || COLLECTED.has(reading.source ?? '')) return [];
    return [
      {
        id: `reported:${reading.label ?? name}`,
        name: reading.label ?? name,
        isPercent: unit === '%',
        source: reading.source,
        href: reading.sourceId,
        lines: [{ value, text: `${value}${unit}`, date: reading.observedAt, isMeasuredDate: false }],
      },
    ];
  });

  return [...collected, ...reported];
}

export const isReported = (group: Pick<ScoreGroup, 'id'>) => group.id.startsWith('reported:');

/** A release's best published result on one benchmark. */
export const bestScore = (model: ModelEntry, id: ScoreBenchmark): ScoreLine | undefined =>
  scoreGroups(model).find((group) => group.id === id)?.lines[0];

/** The one score a list shows: the index, else Arena, else whatever there is. */
export function headline(model: ModelEntry): { group: ScoreGroup; line: ScoreLine } | null {
  const [group] = scoreGroups(model);
  return group ? { group, line: group.lines[0] } : null;
}

export const hasScore = (model: ModelEntry) => headline(model) !== null;

const SETTING_WORDS: Record<string, string> = {
  none: 'no reasoning',
  thinking: 'thinking on',
  reasoning: 'reasoning on',
  'non-thinking': 'thinking off',
  'non-reasoning': 'reasoning off',
};

/** "xhigh effort", "32k thinking tokens", "no reasoning". */
export function settingLabel(setting: string): string {
  return setting
    .split(', ')
    .map((part) => SETTING_WORDS[part] ?? (/^\d+k$/.test(part) ? `${part} thinking tokens` : `${part} effort`))
    .join(', ');
}

/** "170 to 180", when the source publishes how sure it is. */
export function rangeText({ low, high }: ScoreLine, isPercent: boolean): string | null {
  if (low === undefined || high === undefined || low === high) return null;
  return isPercent ? `${low} to ${high}%` : `${Math.round(low)} to ${Math.round(high)}`;
}

/** "Epoch AI, measured 21 Dec", or "Reported by OpenAI, read 21 Oct". */
export function sourceText(group: ScoreGroup, line: ScoreLine, now: Date): string {
  const who = !group.source ? 'Added by you' : isReported(group) ? `Reported by ${group.source}` : group.source;
  const [year, month, day] = (line.date ?? '').split('-').map(Number);
  if (!day) return who;
  return `${who}, ${line.isMeasuredDate ? 'measured' : 'read'} ${shortDate(new Date(year, month - 1, day), now)}`;
}

/** Efforts from least to most. Other settings compare only with themselves. */
const EFFORTS = ['none', 'minimal', 'low', 'medium', 'high', 'xhigh', 'max'];

/**
 * The setting at which several releases can fairly be compared: the highest
 * effort every one of them was tested at. Undefined when they share none.
 */
export function sharedSetting(groups: ScoreGroup[]): { setting: string | undefined } | undefined {
  if (groups.length < 2) return undefined;
  const [first, ...rest] = groups.map((group) => group.lines.map((line) => line.setting));
  const shared = first.filter((setting) => rest.every((settings) => settings.includes(setting)));
  if (shared.length === 0) return undefined;
  shared.sort((a, b) => EFFORTS.indexOf(b ?? '') - EFFORTS.indexOf(a ?? ''));
  return { setting: shared[0] };
}

/** Which result is certainly the best: above every other, with no overlap between their ranges. */
export function clearWinner(lines: (ScoreLine | undefined)[]): number | null {
  const known = lines.flatMap((line, index) => (line ? [{ line, index }] : []));
  if (known.length < 2) return null;
  const top = known.reduce((best, entry) => (entry.line.value > best.line.value ? entry : best));
  const isClear = known.every(
    (entry) => entry === top || (top.line.low ?? top.line.value) > (entry.line.high ?? entry.line.value)
  );
  return isClear ? top.index : null;
}
