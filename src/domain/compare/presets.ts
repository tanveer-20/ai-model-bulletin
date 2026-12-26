/**
 * Showdown presets.
 *
 * Presets used to be lists of hard-coded ids. The catalogue moved on and the
 * ids did not: "Autonomous Code SOTA" and "Speed & Cost Optimizers" named
 * ids that no longer exist and staged nothing, "Open Weights Giants" staged
 * two of three, and "Frontier Titans" stayed on releases months old. A
 * preset is now a rule over the catalogue, so it is always current and
 * always stages releases that exist.
 */
import type { ModelEntry } from '../../types/model';
import { bestScore, hasScore } from '../scores/present';
import { canonicalCreatorName } from '../creators';

export type PresetId = 'frontier' | 'open-weight' | 'coding' | 'speed-cost';

export interface ShowdownPreset {
  id: PresetId;
  label: string;
  /** The releases the preset stages, best first. At most three. */
  modelIds: string[];
}

const SIZE = 3;
const FRONTIER_LABS = ['OpenAI', 'Anthropic', 'Google'];
const newestFirst = (a: ModelEntry, b: ModelEntry) => b.releaseDate.localeCompare(a.releaseDate);

/** Measured releases first, then the newest. */
const measuredThenNewest = (a: ModelEntry, b: ModelEntry) =>
  Number(hasScore(b)) - Number(hasScore(a)) || newestFirst(a, b);

const bySweBench = (a: ModelEntry, b: ModelEntry) =>
  bestScore(b, 'sweBench')!.value - bestScore(a, 'sweBench')!.value || newestFirst(a, b);

const blendedPrice = (model: ModelEntry) => {
  const input = model.pricing?.inputPer1M;
  const output = model.pricing?.outputPer1M;
  return input == null || output == null ? null : (3 * input + output) / 4;
};

const top = (models: ModelEntry[], compare: (a: ModelEntry, b: ModelEntry) => number) =>
  [...models]
    .sort(compare)
    .slice(0, SIZE)
    .map((model) => model.id);

export function buildShowdownPresets(catalogue: ModelEntry[]): ShowdownPreset[] {
  const measured = catalogue.filter(hasScore);

  // The newest measured release from each frontier lab.
  const frontier = FRONTIER_LABS.map(
    (lab) =>
      catalogue
        .filter((model) => canonicalCreatorName(model.creator) === canonicalCreatorName(lab))
        .sort(measuredThenNewest)[0]
  ).filter((model): model is ModelEntry => Boolean(model));

  const openWeight = catalogue.filter((model) => model.categories?.includes('open-weight'));

  const coding = catalogue.filter((model) => bestScore(model, 'sweBench') !== undefined);

  // Cheapest blended price (3:1 input:output) among measured releases, so
  // the comparison has something to compare; paid prices only.
  const priced = measured.filter((model) => {
    const price = blendedPrice(model);
    return price !== null && price > 0;
  });

  return [
    { id: 'frontier', label: 'Frontier Titans', modelIds: frontier.map((model) => model.id) },
    { id: 'open-weight', label: 'Open Weights Giants', modelIds: top(openWeight, measuredThenNewest) },
    { id: 'coding', label: 'Autonomous Code SOTA', modelIds: top(coding, bySweBench) },
    {
      id: 'speed-cost',
      label: 'Speed & Cost Optimizers',
      modelIds: top(priced, (a, b) => blendedPrice(a)! - blendedPrice(b)! || newestFirst(a, b)),
    },
  ];
}
