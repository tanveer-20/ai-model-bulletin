import type { ModelEntry } from '../../types/model';

/**
 * Catalog composition seam.
 *
 * This is a behaviour-preserving extraction of the merge logic that lived
 * inline in `App.tsx` (useMemo over customModels / dbModels / INITIAL_MODELS /
 * syncedModels). It exists so the precedence rules can be pinned by tests
 * before they are intentionally changed.
 *
 * Current precedence (characterised, NOT endorsed):
 *   1. remote (Supabase) models overwrite custom models with the same id
 *   2. custom models are inserted first
 *   3. bundled models are inserted ONLY when the remote catalog is empty
 *   4. synced models are inserted only when the id is absent
 *
 * Rule 3 is a known defect: a partially seeded database silently drops the
 * entire bundled catalog. It is pinned here deliberately so the fix in the
 * data-truth phase is a visible, reviewed change to this file and its test.
 */
export interface ComposeCatalogInput {
  custom?: ModelEntry[];
  remote?: ModelEntry[];
  bundled?: ModelEntry[];
  synced?: ModelEntry[];
}

export function composeCatalog({
  custom = [],
  remote = [],
  bundled = [],
  synced = [],
}: ComposeCatalogInput): ModelEntry[] {
  const map = new Map<string, ModelEntry>();

  custom.forEach((m) => map.set(m.id, m));
  remote.forEach((m) => map.set(m.id, m));

  if (remote.length === 0) {
    bundled.forEach((m) => {
      if (!map.has(m.id)) map.set(m.id, m);
    });
  }

  synced.forEach((m) => {
    if (!map.has(m.id)) map.set(m.id, m);
  });

  return Array.from(map.values());
}
