import type { ModelEntry } from '../../types/model';
import type { BenchmarkKey, Measurement } from '../types';
import { formatContextWindow, formatTokenPrice } from '../../utils/formatters';
import { measurementValue } from '../measurements';
import { syncState } from './legacy';

/**
 * How a release's facts are said on screen.
 *
 * The rule throughout: a value nobody published is a word ("No price"), never
 * a zero, a dash that could be a minus, or the padding a sync writes to fill
 * a required field.
 */

export type Price = { kind: 'none' } | { kind: 'free' } | { kind: 'paid'; input: number; output: number };

export function priceOf(model: ModelEntry): Price {
  const { inputPer1M: input, outputPer1M: output, isFreeTier } = model.pricing;
  if (typeof input !== 'number' || typeof output !== 'number' || Number.isNaN(input + output)) return { kind: 'none' };
  // Zero for both is only a price when the endpoint is known to be free.
  if (input === 0 && output === 0) return { kind: isFreeTier ? 'free' : 'none' };
  return { kind: 'paid', input, output };
}

export const dollars = (value: number) => `$${formatTokenPrice(value)}`;

/** The context window as a short label, or null when it is not known. */
export function contextLabel(model: ModelEntry): string | null {
  const tokens = model.specs.contextWindowTokens;
  return tokens > 0 ? formatContextWindow(tokens) : null;
}

/** A release date, read as a calendar day so it never slips across a time zone. */
export function releaseDay(model: ModelEntry): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(model.releaseDate ?? '');
  if (!match) return null;
  const day = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(day.getTime()) ? null : day;
}

const DAY_MS = 86_400_000;

export function daysSince(day: Date, now: Date): number {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((today.getTime() - day.getTime()) / DAY_MS);
}

/** "23 Dec", with the year only when it is not this one. */
export function shortDate(day: Date, now: Date): string {
  const sameYear = day.getFullYear() === now.getFullYear();
  return day.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', ...(sameYear ? {} : { year: 'numeric' }) });
}

export const longDate = (day: Date) =>
  day.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });

export function ago(days: number): string {
  if (days < -1) return `in ${-days} days`;
  if (days <= 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 21) return `${days} days ago`;
  if (days < 60) return `${Math.round(days / 7)} weeks ago`;
  if (days < 365) return `${Math.round(days / 30.4)} months ago`;
  return 'over a year ago';
}

/** A release is marked new for two weeks. */
export const isFresh = (model: ModelEntry, now: Date) => {
  const day = releaseDay(model);
  return day !== null && daysSince(day, now) <= 14;
};

const join = (parts: string[]) =>
  parts.length < 2 ? parts.join('') : `${parts.slice(0, -1).join(', ')} and ${parts[parts.length - 1]}`;

const sentence = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** "text+image+file->text" as "Text, images and files in, text out". */
export function modalityLabel(raw: string | undefined): string | null {
  if (!raw?.trim()) return null;
  const words: Record<string, string> = { image: 'images', file: 'files' };
  const [from, to] = raw.split('->').map((side) =>
    join(
      side
        .split(/[+,]/)
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => words[part] ?? part)
    )
  );
  return sentence(to ? `${from} in, ${to} out` : from);
}

export interface Spec {
  label: string;
  value: string;
}

/**
 * The specifications somebody actually wrote down.
 *
 * A synced release arrives with its required fields padded ("Transformer",
 * "Commercial API", 8,192 tokens). Only its modality comes from the source.
 */
export function knownSpecs(model: ModelEntry): Spec[] {
  const { specs } = model;
  const modality = modalityLabel(specs.modality);
  if (syncState(model) !== 'none') {
    return modality && specs.modality.includes('->') ? [{ label: 'Works with', value: modality }] : [];
  }
  const rows: [string, string | null | undefined][] = [
    ['Works with', modality],
    ['Reasoning', specs.reasoningCapability === 'Standard' ? null : specs.reasoningCapability],
    ['Architecture', specs.architecture],
    ['Parameters', specs.parameters],
    ['Longest answer', specs.maxOutputTokens > 0 ? `${specs.maxOutputTokens.toLocaleString('en-US')} tokens` : null],
    ['Licence', specs.license],
  ];
  return rows.flatMap(([label, value]) => (value?.trim() && !/^(undisclosed|unknown)/i.test(value.trim()) ? [{ label, value: value.trim() }] : []));
}

/** The attributes of a comparison that are padding on a synced release. */
const PADDED_ROWS = new Set(['maxOutput', 'architecture', 'license']);

export const isPadding = (rowKey: string, model: ModelEntry) => PADDED_ROWS.has(rowKey) && syncState(model) !== 'none';

export interface Score {
  key: BenchmarkKey;
  /** The benchmark's plain name. */
  name: string;
  value: number;
  /** The number as written, with its unit. */
  text: string;
  /** 0 to 100 for a percentage; absent for Elo and speed, which have no full mark. */
  percent?: number;
  reading: Measurement;
}

const BENCHMARKS: { key: BenchmarkKey; name: string; unit?: string }[] = [
  { key: 'gpqaDiamond', name: 'GPQA Diamond' },
  { key: 'sweBench', name: 'SWE-bench' },
  { key: 'mmluPro', name: 'MMLU-Pro' },
  { key: 'math500', name: 'MATH-500' },
  { key: 'humanEval', name: 'HumanEval' },
  { key: 'chatbotArenaElo', name: 'Arena Elo', unit: '' },
  { key: 'tokensPerSecond', name: 'Output speed', unit: ' tokens/s' },
];

/** Every published score of a release, the most widely published benchmark first. */
export function scoresOf(model: ModelEntry): Score[] {
  return BENCHMARKS.flatMap(({ key, name, unit }) => {
    const reading = model.benchmarks[key];
    const value = measurementValue(reading);
    if (!reading || value === undefined) return [];
    return unit === undefined
      ? [{ key, name, value, text: `${value}%`, percent: Math.max(0, Math.min(100, value)), reading }]
      : [{ key, name, value, text: `${value}${unit}`, reading }];
  });
}

/** "GPQA Diamond (high)" was measured at "high" effort. Other notes in brackets are not efforts. */
export const effortOf = (reading: Measurement) =>
  /\((minimal|low|medium|high|xhigh|max)\)/i.exec(reading.label ?? '')?.[1].toLowerCase() ?? null;
