import type { ModelEntry } from '../../types/model';
import { isRecentRelease } from './legacy';
import { measurementValue, settledReadings } from '../measurements';
import type { Measurement } from '../types';

/**
 * Catalog composition seam.
 *
 * Four sources contribute to the catalog:
 *
 * | Source      | What it is                                    | Authority |
 * |-------------|-----------------------------------------------|-----------|
 * | `custom`    | models the user added themselves              | highest   |
 * | `remote`    | the server catalogue (Supabase)                | high      |
 * | `synced`    | live endpoints tracked from OpenRouter         | medium    |
 * | `bundled`   | the committed snapshot, used when offline      | lowest    |
 *
 * Every source is always merged. The previous implementation only merged the
 * bundled snapshot when the remote catalogue happened to be *empty*, so a
 * partially seeded database silently removed the entire curated catalogue
 * from the app.
 */
export interface ComposeCatalogInput {
  custom?: ModelEntry[];
  remote?: ModelEntry[];
  bundled?: ModelEntry[];
  synced?: ModelEntry[];
  /** Injected so "is this a new release?" is deterministic. */
  now?: Date;
}

export function composeCatalog({
  custom = [],
  remote = [],
  bundled = [],
  synced = [],
  now = new Date(),
}: ComposeCatalogInput): ModelEntry[] {
  const map = new Map<string, ModelEntry>();

  /**
   * A reading someone published does not disappear because a copy of the
   * same release walks over it. Whatever layer a release belongs to after
   * precedence, its benchmark map is settled on the way in, and when the
   * winning entry cannot even read a key the buried one could, the buried
   * reading is carried forward — with the provenance that makes it true.
   */
  const apply = (models: ModelEntry[]) => {
    for (const incoming of models) {
      const model = { ...incoming, benchmarks: settledReadings(incoming.benchmarks) };
      const buried = map.get(model.id);
      if (!buried) {
        map.set(model.id, model);
        continue;
      }

      const buriedReadings = buried.benchmarks ?? {};
      const mine = model.benchmarks ?? {};
      const carried: Partial<Record<string, Measurement>> = {};
      for (const key of Object.keys(buriedReadings) as (keyof ModelEntry['benchmarks'])[]) {
        // The settled release wins by precedence unless it cannot read a
        // key that the buried release could.
        if (measurementValue(mine[key]) === undefined && measurementValue(buriedReadings[key]) !== undefined) {
          carried[key] = buriedReadings[key];
        }
      }
      map.set(model.id, Object.keys(carried).length > 0
        ? { ...model, benchmarks: { ...mine, ...carried } }
        : model);
    }
  };

  apply(bundled);
  apply(synced);
  apply(remote);
  apply(custom);

  return Array.from(map.values()).map((model) => ({
    ...model,
    // "New" is a fact about the release date, not a permanent badge. The
    // catalogue used to mark every synced endpoint as new forever.
    isNew: isRecentRelease(model.releaseDate, now),
  }));
}
