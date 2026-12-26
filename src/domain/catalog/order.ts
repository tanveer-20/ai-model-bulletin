import type { ModelEntry } from '../../types/model';
import { bestScore } from '../scores/present';
import { priceOf, releaseDay } from './present';

/** What the releases list can be ordered by. */
export type OrderKey = 'date' | 'price' | 'context' | 'score';
export type Direction = 'asc' | 'desc';

export interface Order {
  key: OrderKey;
  direction: Direction;
}

export const ORDERS: { key: OrderKey; label: string; first: Direction }[] = [
  { key: 'date', label: 'Newest', first: 'desc' },
  { key: 'price', label: 'Price', first: 'asc' },
  { key: 'context', label: 'Context', first: 'desc' },
  { key: 'score', label: 'Score', first: 'desc' },
];

const valueFor: Record<OrderKey, (model: ModelEntry) => number | null> = {
  date: (model) => releaseDay(model)?.getTime() ?? null,
  price: (model) => {
    const price = priceOf(model);
    // Output dominates what a reader pays; input settles the ties.
    return price.kind === 'none' ? null : price.kind === 'free' ? 0 : price.output + price.input / 10_000;
  },
  context: (model) => (model.specs.contextWindowTokens > 0 ? model.specs.contextWindowTokens : null),
  score: (model) => bestScore(model, 'index')?.value ?? null,
};

/** Choosing the current order again turns it round; a new one starts its natural way. */
export function nextOrder(current: Order, key: OrderKey): Order {
  if (current.key === key) return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
  return { key, direction: ORDERS.find((order) => order.key === key)!.first };
}

/** Order the releases. A value nobody published is last in both directions. */
export function orderReleases(models: ModelEntry[], { key, direction }: Order): ModelEntry[] {
  const value = valueFor[key];
  const sign = direction === 'asc' ? 1 : -1;
  const newestFirst = (a: ModelEntry, b: ModelEntry) => (valueFor.date(b) ?? 0) - (valueFor.date(a) ?? 0);

  // Arena is on a scale of its own, so it only orders the releases without an index.
  const arena = (model: ModelEntry) => (key === 'score' ? (bestScore(model, 'arena')?.value ?? null) : null);
  const byArena = (a: ModelEntry, b: ModelEntry) => {
    const left = arena(a);
    const right = arena(b);
    if (left === null || right === null) return Number(left === null) - Number(right === null);
    return (left - right) * sign;
  };

  return [...models].sort((a, b) => {
    const left = value(a);
    const right = value(b);
    if (left === null || right === null)
      return Number(left === null) - Number(right === null) || byArena(a, b) || newestFirst(a, b);
    return (left - right) * sign || newestFirst(a, b);
  });
}
