import type { ModelEntry } from '../../types/model';
import { displayName, isRecentRelease } from './legacy';
import {
  COMMUNITY_CREATOR_ID,
  canonicalCreatorName,
  creatorDisplayName,
  creatorIdForName,
  getCreator,
} from '../creators';
import { measurementValue, settledReadings } from '../measurements';
import type { Measurement } from '../types';

const COMMUNITY_LABELS = new Set(
  [creatorDisplayName(COMMUNITY_CREATOR_ID), ...getCreator(COMMUNITY_CREATOR_ID).aliases].map((label) =>
    label.toLowerCase()
  )
);

/** One release, however a source spells its name or lab. */
function releaseKey(model: ModelEntry): string {
  return `${canonicalCreatorName(model.creator)}|${displayName(model).toLowerCase().replace(/\s+/g, ' ')}`;
}

/** The same release by its slug: `kimi-k3` is `moonshotai/kimi-k3`, whatever is added to its name. */
function slugKey(model: ModelEntry): string {
  const source = model.stableId?.startsWith('openrouter:') ? model.stableId.split('/').pop()! : model.id;
  const slug = source
    .replace(/:.*$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  return `${canonicalCreatorName(model.creator)}|${slug}`;
}

/**
 * The entry as every view should print it: the registry's label for its lab
 * ("Meta" → "Meta AI"), and its readable name (no "Vendor:" line, no
 * routing-tier suffix). A lab the registry does not know keeps its own label.
 */
function readable(model: ModelEntry): ModelEntry {
  const creatorId = creatorIdForName(model.creator);
  let creator = creatorId === COMMUNITY_CREATOR_ID ? model.creator : creatorDisplayName(creatorId);
  let creatorLogoColor = model.creatorLogoColor;

  // Caches written before stable ids filed every unfamiliar namespace under
  // "Open Community", and with no stable id the label cannot be re-derived
  // from the source. Upstream's "Vendor:" line still names the lab.
  if (COMMUNITY_LABELS.has(model.creator.trim().toLowerCase())) {
    const vendor = model.name.match(/^(.{1,48}?):\s*\S/)?.[1].trim();
    if (vendor) {
      const vendorId = creatorIdForName(vendor);
      if (vendorId === COMMUNITY_CREATOR_ID) {
        creator = vendor;
      } else {
        creator = creatorDisplayName(vendorId);
        creatorLogoColor = getCreator(vendorId).color;
      }
    }
  }

  return { ...model, creator, creatorLogoColor, name: displayName({ ...model, creator }) };
}

/**
 * A reading someone published does not disappear because a newer copy of the
 * same release could not read it. `model` wins key by key, except where it
 * has no number and `buried` does: that reading is carried across, with the
 * provenance that makes it true.
 */
export function carryReadings(model: ModelEntry, buried: ModelEntry): ModelEntry {
  const buriedReadings = buried.benchmarks ?? {};
  const mine = model.benchmarks ?? {};
  const carried: Partial<Record<string, Measurement>> = {};
  for (const key of Object.keys(buriedReadings) as (keyof ModelEntry['benchmarks'])[]) {
    if (measurementValue(mine[key]) === undefined && measurementValue(buriedReadings[key]) !== undefined) {
      carried[key] = buriedReadings[key];
    }
  }
  return Object.keys(carried).length > 0 ? { ...model, benchmarks: { ...mine, ...carried } } : model;
}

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
  const settle = (incoming: ModelEntry): ModelEntry => ({
    ...incoming,
    benchmarks: settledReadings(incoming.benchmarks),
  });

  const apply = (models: ModelEntry[]) => {
    for (const incoming of models) {
      const model = settle(incoming);
      const buried = map.get(model.id);
      map.set(model.id, buried ? carryReadings(model, buried) : model);
    }
  };

  apply(bundled);

  // A synced endpoint carries its own id ("synced-google-gemini-3-7-flash"),
  // so matching by id alone listed a release the catalogue already curates a
  // second time. A synced copy of a curated release is folded into the
  // curated entry: the curated text stands, and any reading only the copy
  // could take is carried across.
  const curatedBy = new Map(
    bundled.flatMap((model) => [releaseKey(model), slugKey(model)].map((key) => [key, model.id]))
  );
  for (const incoming of synced) {
    const curatedId = map.has(incoming.id)
      ? undefined
      : (curatedBy.get(releaseKey(incoming)) ?? curatedBy.get(slugKey(incoming)));
    const curated = curatedId ? map.get(curatedId) : undefined;
    if (curatedId && curated) {
      map.set(curatedId, carryReadings(curated, settle(incoming)));
    } else {
      apply([incoming]);
    }
  }
  apply(remote);
  apply(custom);

  return Array.from(map.values()).map((model) => ({
    ...readable(model),
    // "New" is a fact about the release date, not a permanent badge. The
    // catalogue used to mark every synced endpoint as new forever.
    isNew: isRecentRelease(model.releaseDate, now),
  }));
}
