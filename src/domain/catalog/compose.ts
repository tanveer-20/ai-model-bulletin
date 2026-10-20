import type { ModelEntry } from '../../types/model';
import { isRecentRelease } from './legacy';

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

  // Lowest precedence first, so higher precedence overwrites in place.
  const apply = (models: ModelEntry[]) => {
    for (const model of models) {
      map.set(model.id, model);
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
