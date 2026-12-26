import type { ModelEntry } from '../../types/model';
import { syncState } from '../catalog/legacy';
import { hasScore } from '../scores/present';
import { priceOf } from './present';

/**
 * What the reader can narrow the catalogue by.
 *
 * The old toolbar mixed four different kinds of question into one row of
 * chips: what a model *is* (a category), who made it (a creator), how old
 * it is (new), and whether the reader has saved it. They are separate facets
 * now, because they answer separate questions.
 */

export type CategoryFacet =
  'all' | 'new' | 'saved' | 'measured' | 'frontier' | 'open-weight' | 'reasoning' | 'coding' | 'multimodal' | 'free';

export interface RadarFilter {
  query: string;
  category: CategoryFacet;
  creator: string;
}

export const DEFAULT_FILTER: RadarFilter = {
  query: '',
  category: 'all',
  creator: 'all',
};

export const CATEGORY_LABELS: Record<CategoryFacet, string> = {
  all: 'All releases',
  new: 'New drops',
  saved: 'Saved',
  measured: 'Has benchmarks',
  frontier: 'Frontier',
  'open-weight': 'Open weight',
  reasoning: 'Reasoning',
  coding: 'Coding',
  multimodal: 'Multimodal',
  free: 'Free access',
};

const CATEGORY_MATCHERS: Record<Exclude<CategoryFacet, 'all' | 'new' | 'saved'>, (model: ModelEntry) => boolean> = {
  measured: hasScore,
  frontier: (model) => model.categories.includes('frontier'),
  'open-weight': (model) => model.categories.includes('open-weight') || Boolean(model.links?.huggingFace),
  reasoning: (model) => model.categories.includes('reasoning'),
  coding: (model) => model.categories.includes('coding'),
  multimodal: (model) =>
    model.categories.includes('multimodal') || /image|video|audio/.test(model.specs.modality?.split('->')[0] ?? ''),
  free: (model) => priceOf(model).kind === 'free',
};

export interface FilterContext {
  /** The model ids the reader has saved. */
  savedIds: string[];
  /** Today, so "new" means the same thing all day. */
  now: Date;
}

/** A release counts as new for 30 days. */
export function isNewRelease(releaseDate: string, now: Date): boolean {
  const released = new Date(releaseDate).getTime();
  if (Number.isNaN(released)) return false;
  return now.getTime() - released <= 30 * 86_400_000;
}

const words = (text: string) =>
  text
    .toLowerCase()
    .replace(/[-_\s]+/g, ' ')
    .trim();

/** Every word typed has to appear, so "gpt 5.6" finds GPT-5.6 Sol. */
export function matchesQuery(model: ModelEntry, query: string): boolean {
  const asked = words(query);
  if (!asked) return true;

  const said = [model.name, model.creator, model.badge, model.headline];
  // A synced release has its architecture and licence padded in, and a search
  // for the padding would match nearly everything.
  if (syncState(model) === 'none') said.push(model.specs.architecture, model.specs.license);
  const text = words(said.join(' '));
  return asked.split(' ').every((word) => text.includes(word));
}

export function matchesFilter(model: ModelEntry, filter: RadarFilter, context: FilterContext): boolean {
  if (!matchesQuery(model, filter.query)) return false;

  if (filter.creator !== 'all' && model.creator !== filter.creator) return false;

  switch (filter.category) {
    case 'all':
      return true;
    case 'new':
      return isNewRelease(model.releaseDate, context.now);
    case 'saved':
      return context.savedIds.includes(model.id);
    default:
      return CATEGORY_MATCHERS[filter.category](model);
  }
}

export function applyFilter(models: ModelEntry[], filter: RadarFilter, context: FilterContext): ModelEntry[] {
  return models.filter((model) => matchesFilter(model, filter, context));
}

export interface CreatorFacet {
  creator: string;
  count: number;
  color: string;
}

export function creatorFacets(models: ModelEntry[]): CreatorFacet[] {
  const counts = new Map<string, { count: number; color: string }>();

  for (const model of models) {
    const existing = counts.get(model.creator);
    if (existing) existing.count++;
    else counts.set(model.creator, { count: 1, color: model.creatorLogoColor });
  }

  return [...counts.entries()]
    .map(([creator, info]) => ({ creator, count: info.count, color: info.color }))
    .sort((a, b) => b.count - a.count || a.creator.localeCompare(b.creator));
}

/** How many releases each category holds, for the facet list. */
export function categoryFacets(
  models: ModelEntry[],
  context: FilterContext
): { category: CategoryFacet; count: number }[] {
  const categories: CategoryFacet[] = [
    'all',
    'new',
    'saved',
    'measured',
    'frontier',
    'open-weight',
    'reasoning',
    'coding',
    'multimodal',
    'free',
  ];

  return categories.map((category) => ({
    category,
    count: models.filter((model) => matchesFilter(model, { ...DEFAULT_FILTER, category }, context)).length,
  }));
}

/** Where a release's reading came from, for the badge on its row. */
export function provenanceLabel(model: ModelEntry): string {
  const state = syncState(model);
  if (state === 'live') return 'Live';
  if (state === 'cached') return 'Cached';
  return 'Curated';
}
