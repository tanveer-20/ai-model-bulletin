import type { ModelEntry } from '../../types/model';
import { CURATED_SOURCE_IDS } from './curatedIds';
import type { ScoreFile } from './types';

/** The OpenRouter id of a release, without a routing suffix, whichever layer the release came from. */
export function sourceIdOf(model: Pick<ModelEntry, 'links' | 'stableId'> & { id?: string }): string | undefined {
  const id =
    /^openrouter:(.+)$/.exec(model.stableId ?? '')?.[1] ??
    CURATED_SOURCE_IDS[model.id ?? ''] ??
    /openrouter\.ai\/(.+)$/.exec(model.links?.openRouter ?? '')?.[1];
  return id?.replace(/:.*$/, '');
}

/**
 * Gives each release its scores.
 *
 * This happens after the catalogue's layers are combined, so an old copy of a
 * release in any of them cannot hide a new score.
 */
export function attachScores(models: ModelEntry[], { feeds, models: byId }: ScoreFile): ModelEntry[] {
  return models.map((model) => {
    const readings = model.isUserAdded ? undefined : byId[sourceIdOf(model) ?? ''];
    if (!readings) return model;
    return {
      ...model,
      // Without a test date, the honest one is the day we last read it.
      scores: readings.map((reading) =>
        reading.measuredAt ? reading : { ...reading, checkedAt: feeds[reading.benchmark]?.checkedAt }
      ),
    };
  });
}
