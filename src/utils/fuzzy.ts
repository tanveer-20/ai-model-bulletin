/**
 * A small subsequence matcher for the command palette.
 *
 * Typing "gpt5" should find "GPT-5.6 Sol": the characters the reader typed
 * have to appear in order, but not necessarily side by side.
 */

export type MatchKind = 'prefix' | 'word' | 'subsequence' | 'none';

export function matchKind(query: string, target: string): MatchKind {
  const q = query.trim().toLowerCase();
  const t = target.toLowerCase();

  if (!q) return 'prefix';
  if (t.startsWith(q)) return 'prefix';
  if (t.split(/[\s\-_/:.]+/).some((word) => word.startsWith(q))) return 'word';

  let index = 0;
  for (const character of t) {
    if (character === q[index]) index++;
    if (index === q.length) return 'subsequence';
  }

  return 'none';
}

export function fuzzyMatch(query: string, target: string): boolean {
  return matchKind(query, target) !== 'none';
}

const RANK: Record<MatchKind, number> = {
  prefix: 0,
  word: 1,
  subsequence: 2,
  none: 3,
};

/**
 * Order a list by how well it matches. An exact prefix beats a word match,
 * which beats a scattered one. Ties keep the original order, so a list that
 * was deliberately ordered stays that way.
 */
export function rankByMatch<T>(
  query: string,
  items: T[],
  toText: (item: T) => string
): T[] {
  if (!query.trim()) return items;

  return items
    .map((item, index) => ({ item, index, kind: matchKind(query, toText(item)) }))
    .filter((entry) => entry.kind !== 'none')
    .sort((a, b) => RANK[a.kind] - RANK[b.kind] || a.index - b.index)
    .map((entry) => entry.item);
}
