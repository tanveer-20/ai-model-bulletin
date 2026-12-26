import { SCORE_ALIASES } from './aliases';
import type { RawResult } from './sources';
import type { ScoreReading } from './types';

/**
 * Which release a published name means.
 *
 * A wrong score is worse than a missing one, so a name is placed only when it
 * is exactly one release's name once spelling is evened out. Whatever is left
 * over in the name ("fallback", "GGUF", "Instant") makes it a different model.
 * Names that cannot be placed are reported, never guessed.
 */

/** A release that can appear in the catalogue. */
export interface Release {
  /** The OpenRouter id, without a routing suffix. */
  id: string;
  name?: string;
  /** Other published spellings: the dated slug, the Hugging Face repository. */
  otherNames?: string[];
  /** ISO date. */
  releasedAt?: string;
}

const SETTING = 'none|minimal|low|medium|high|xhigh|max|thinking|non-thinking|reasoning|non-reasoning|\\d+k';
const SETTING_AT_END = new RegExp(`(_|\\s*\\()(${SETTING})\\)?$`, 'i');
const VENDOR =
  /^(openai|anthropic|google|meta|amazon|tencent|alibaba|nvidia|mistral ai|mistralai|xai|xiaomi|ibm)[\s:_-]+/;
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
/** How far a dated name may sit from the release it belongs to. */
const DATE_TOLERANCE_MS = 45 * 86_400_000;

interface ParsedName {
  /** The name with its spelling evened out and its date and setting removed. */
  stem: string;
  /** The digits of a date in the name: `20260305`, `0813`, `202506`. */
  date?: string;
  setting?: string;
}

const even = (text: string) =>
  text
    .replace(/[.\s_-]+/g, '-')
    // "Qwen 3.7" is "Qwen3.7", and "fable-5" is "fable5".
    .replace(/([a-z])-(?=\d)/g, '$1')
    .replace(/^-|-$/g, '')
    .replace(/-(it|instruct)$/, '');

const TRAILING_DATE =
  /-?((?:20\d{2})-?(?:0[1-9]|1[0-2])-?(?:[0-2]\d|3[01])|(?:0[1-9]|1[0-2])-?(?:[0-2]\d|3[01])|2[4-9](?:0[1-9]|1[0-2]))$/;

/** Reads a published name, or returns null when it carries a note nobody has taught us. */
export function parseName(raw: string): ParsedName | null {
  let name = raw.trim().toLowerCase().replace(/^.*\//, '').replace(/:.*$/, '');
  let date: string | undefined;
  const settings: string[] = [];

  let isKnown = true;
  name = name.replace(/\s*\(([^)]*)\)/g, (_, note: string) => {
    for (const part of note.split(',').map((piece) => piece.trim())) {
      const month = /^([a-z]{3})[a-z]* (20\d{2})$/.exec(part);
      if (new RegExp(`^(${SETTING})$`).test(part)) settings.push(part);
      else if (/^thinking[ -](minimal|low|medium|high|\d+k)$/.test(part))
        settings.push(part.replace(/^thinking[ -]/, ''));
      else if (/^(\d{4}|\d{8}|\d{4}-\d{2}-\d{2})$/.test(part)) date = part.replace(/-/g, '');
      else if (month && MONTHS.includes(month[1]))
        date = month[2] + String(MONTHS.indexOf(month[1]) + 1).padStart(2, '0');
      else isKnown = false;
    }
    return '';
  });
  if (!isKnown) return null;

  name = name.replace(new RegExp(`_(${SETTING})$`), (_, setting: string) => {
    settings.unshift(setting);
    return '';
  });
  name = name.replace(VENDOR, '');

  // A bare "-max" or "-thinking" can be part of the model's own name.
  name = name.replace(/-(non-reasoning|reasoning|xhigh)$/, (_, setting: string) => {
    settings.push(setting);
    return '';
  });

  if (!date) {
    const found = TRAILING_DATE.exec(name);
    // "GLM 4.7" and "Hy4" end in digits too; a date follows a separator.
    if (found && found.index > 0 && found[0].startsWith('-')) {
      date = found[1].replace(/-/g, '');
      name = name.slice(0, found.index);
    }
  }

  return { stem: even(name), ...(date && { date }), ...(settings.length > 0 && { setting: settings.join(', ') }) };
}

/** Whether the digits of a date fall near the day a release came out. */
function isNear(date: string, releasedAt: string | undefined): boolean {
  if (!releasedAt) return false;
  const released = Date.parse(releasedAt);
  const year = releasedAt.slice(0, 4);
  const at = (y: string, m: string, d: string) =>
    Math.abs(Date.parse(`${y}-${m}-${d}`) - released) <= DATE_TOLERANCE_MS;
  if (date.length === 8) return at(date.slice(0, 4), date.slice(4, 6), date.slice(6));
  if (date.length === 6) return at(date.slice(0, 4), date.slice(4), '15');
  const [left, right] = [date.slice(0, 2), date.slice(2)];
  return Number(left) > 12 ? at(`20${left}`, right, '15') : at(year, left, right);
}

interface Entry {
  release: Release;
  date?: string;
}

export interface Unplaced {
  name: string;
  benchmark: ScoreReading['benchmark'];
  reason: 'no release has this name' | 'two releases have this name' | 'a different dated version' | 'unread note';
}

export interface Placed {
  models: Record<string, ScoreReading[]>;
  unplaced: Unplaced[];
}

/** The release each result belongs to, and the results that belong to none. */
export function placeResults(results: RawResult[], releases: Release[]): Placed {
  // A release's own id and name outrank the other places its name appears.
  const own = new Map<string, Entry[]>();
  const other = new Map<string, Entry[]>();
  const add = (index: Map<string, Entry[]>, raw: string, release: Release) => {
    const parsed = parseName(raw.replace(/^[^:/]+: /, ''));
    if (!parsed) return;
    const entries = index.get(parsed.stem) ?? [];
    if (!entries.some((entry) => entry.release.id === release.id && entry.date === parsed.date))
      entries.push({ release, date: parsed.date });
    index.set(parsed.stem, entries);
  };
  for (const release of releases) {
    add(own, release.id, release);
    if (release.name) add(own, release.name, release);
    for (const name of release.otherNames ?? []) add(other, name, release);
  }
  const byId = new Map(releases.map((release) => [release.id, release]));
  const aliases = new Map(Object.entries(SCORE_ALIASES).map(([name, id]) => [even(name.toLowerCase()), id]));

  const only = (entries: Entry[]) => {
    const ids = new Set(entries.map((entry) => entry.release.id));
    return ids.size === 1 ? entries[0].release : ids.size > 1 ? ('ambiguous' as const) : undefined;
  };

  const find = (parsed: ParsedName, index: Map<string, Entry[]>) => {
    const entries = index.get(parsed.stem) ?? [];
    if (!parsed.date)
      return only(entries.filter((entry) => !entry.date)) ?? (entries.length > 0 ? ('other date' as const) : undefined);
    // "20260813" and "0813" are the same day, written long and short.
    const exact = only(
      entries.filter(({ date }) => date && (date.endsWith(parsed.date!) || parsed.date!.endsWith(date)))
    );
    if (exact) return exact;
    const near = only(entries.filter((entry) => !entry.date && isNear(parsed.date!, entry.release.releasedAt)));
    return near ?? (entries.length > 0 ? ('other date' as const) : undefined);
  };

  const placed: { result: RawResult; release: Release; setting?: string }[] = [];
  const unplaced: Unplaced[] = [];

  for (const result of results) {
    const bare = result.name.replace(SETTING_AT_END, '');
    const alias = aliases.get(even(bare.toLowerCase()));
    // An aliased name is already understood. Only its setting is left to read.
    const parsed = parseName(alias === undefined ? result.name : `x${result.name.slice(bare.length)}`);
    const found = !parsed
      ? 'unread'
      : alias === undefined
        ? (find(parsed, own) ?? find(parsed, other))
        : byId.get(alias ?? '');

    if (found && typeof found === 'object') placed.push({ result, release: found, setting: parsed!.setting });
    else
      unplaced.push({
        name: result.name,
        benchmark: result.benchmark,
        reason:
          found === 'unread'
            ? 'unread note'
            : found === 'other date'
              ? 'a different dated version'
              : found === 'ambiguous'
                ? 'two releases have this name'
                : 'no release has this name',
      });
  }

  const chosen = new Map<string, (typeof placed)[number] | null>();
  for (const entry of placed) {
    const key = `${entry.release.id} ${entry.result.benchmark} ${entry.setting ?? ''}`;
    const rival = chosen.get(key);
    chosen.set(key, rival ? newer(entry, rival) : rival === null ? null : entry);
  }

  const models: Record<string, ScoreReading[]> = {};
  for (const entry of chosen.values()) {
    if (!entry) continue;
    const { name: _name, votes: _votes, ...reading } = entry.result;
    (models[entry.release.id] ??= []).push({ ...reading, ...(entry.setting && { setting: entry.setting }) });
  }
  return { models, unplaced };
}

/** Two results for the same thing: the newer, then the one with more votes, else neither. */
function newer<T extends { result: RawResult }>(a: T, b: T): T | null {
  const byDay = (a.result.measuredAt ?? '').localeCompare(b.result.measuredAt ?? '');
  const order = byDay || (a.result.votes ?? 0) - (b.result.votes ?? 0);
  if (order) return order > 0 ? a : b;
  return a.result.value === b.result.value ? a : null;
}
