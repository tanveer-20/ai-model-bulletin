import type { ModelEntry } from '../../types/model';
import { syncState } from './legacy';

/**
 * What state the catalogue is in.
 *
 * The application used to carry a green "LIVE TELEMETRY" badge in its
 * header whatever the data actually was — over a cached snapshot, over an
 * offline sample. A badge that cannot be false is worth nothing, so the
 * state is worked out from the releases themselves and said plainly, once,
 * at the top of the list.
 */
export type CatalogueState = 'live' | 'cached' | 'curated';

export interface CatalogueStatus {
  /** The state of the catalogue as a whole. */
  state: CatalogueState;
  /** The phrase for the header line. */
  label: string;
}

/**
 * The state of the catalogue, and the phrase that describes it.
 *
 * A release that was read during this session makes the catalogue live; one
 * restored from a cache makes it a cached reading; one that only exists in
 * the curated layer is the curated catalogue.
 */
export function catalogueStatus(
  models: ModelEntry[],
  readAt?: string | null
): CatalogueStatus {
  const states = models.map((model) => syncState(model));

  if (states.includes('live')) {
    return { state: 'live', label: 'Live reading' };
  }

  if (states.includes('cached')) {
    return {
      state: 'cached',
      label: readAt ? `Cached reading, read at ${readAt}` : 'Cached reading',
    };
  }

  return { state: 'curated', label: 'Curated catalogue' };
}

/**
 * Whether a release should carry a freshness badge of its own.
 *
 * The catalogue's state is already stated at the top of the list. A badge on
 * every row would say the same thing forty-eight times; it is only worth
 * showing on the rows that differ from the rest.
 */
export function showsFreshnessBadge(
  model: ModelEntry,
  catalogue: CatalogueState
): boolean {
  const state = syncState(model);
  if (state === 'none') return false;
  if (catalogue === 'live') return state !== 'live';
  if (catalogue === 'cached') return state !== 'cached';
  return false;
}
