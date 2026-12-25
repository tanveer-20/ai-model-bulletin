/**
 * The Live Wire reads from three outside sources. Each one can be live, or
 * it can be a set of illustrative entries standing in for a source that could
 * not be reached. The reader deserves to know which one they are looking at,
 * and when the data was read — a count on its own says nothing about how old
 * the numbers are.
 */

export type WireSource = 'news' | 'openrouter' | 'huggingface';

export type WireFreshness = 'live' | 'sample';

export interface WireSourceState {
  /** Whether the entries came from the source or are a stand-in. */
  freshness: WireFreshness;
  /** When the source was read, as a timestamp. Null before the first read. */
  fetchedAt: number | null;
  /** How many entries the source returned. */
  count: number;
}

export interface WireSourceStatus {
  /** A short label for the tab: "Live" or "Unreachable". */
  label: string;
  /** A sentence saying where the entries came from. */
  detail: string;
  /** When the source was read, kept apart so it can be masked in snapshots. */
  readAt?: string;
  /** True when the entries are a stand-in, and so must not be shown. */
  illustrative: boolean;
}

/** How many entries the OpenRouter list shows before the reader asks for more. */
export const WIRE_PAGE_SIZE = 30;

const SOURCE_NAMES: Record<WireSource, string> = {
  news: 'Hacker News',
  openrouter: 'OpenRouter',
  huggingface: 'the Hugging Face Hub',
};

/** The clock, in the reader's own time, without the seconds. */
export function formatClock(timestamp: number): string {
  // The same reading as the catalogue's "read at", so the app tells time one way.
  return new Date(timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

/**
 * Say plainly where the entries on a tab came from.
 *
 * A sample stands in for a source that could not be read. It is not current,
 * so the tab says the source was unreachable and the entries are not shown.
 */
export function describeSource(source: WireSource, state: WireSourceState): WireSourceStatus {
  const name = SOURCE_NAMES[source];
  const readAt = state.fetchedAt === null ? 'Not yet read' : `Read at ${formatClock(state.fetchedAt)}`;

  if (state.freshness === 'sample') {
    return {
      label: 'Unreachable',
      detail: `${name.charAt(0).toUpperCase()}${name.slice(1)} could not be reached.`,
      readAt,
      illustrative: true,
    };
  }

  return {
    label: 'Live',
    detail: `Live from ${name}.`,
    readAt,
    illustrative: false,
  };
}

/** The entries to show for a list that is revealed in batches. */
export function visibleSlice<T>(items: T[], limit: number): T[] {
  return items.slice(0, Math.max(0, limit));
}

/** The next limit when the reader asks for more entries. */
export function nextLimit(limit: number, total: number, step: number = WIRE_PAGE_SIZE): number {
  return Math.min(total, limit + step);
}

/** A sentence saying how much of a list is on screen. */
export function describeWindow(shown: number, total: number): string {
  if (total <= 0) return 'Nothing to show';
  if (shown >= total) return `Showing all ${total}`;
  return `Showing ${shown} of ${total}`;
}
