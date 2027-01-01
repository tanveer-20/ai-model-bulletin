import type { CuratedModel, ModelBenchmarks, ModelEntry } from '../../types/model';
import { CURATED_PROVENANCE } from '../../data/curatedProvenance';
import { measurementValue, settledReadings, type StoredReadings } from '../measurements';
import type { BenchmarkKey } from '../types';

/** What the provenance table holds for one release. */
interface CuratedProvenance {
  sourceId: string;
  observedAt: string;
  benchmarks: Partial<Record<BenchmarkKey, { label?: string }>>;
}

/** The table, as a lookup rather than a literal. */
const PROVENANCE = CURATED_PROVENANCE as Record<string, CuratedProvenance>;

/**
 * The curated catalogue, joined with its provenance.
 *
 * The entries in `src/data/` are written the way an editor writes them:
 * `sweBench: 64.6`. Where that number came from is kept beside the
 * catalogue rather than inside it, in `src/data/curatedProvenance.ts`, and
 * joined in here.
 *
 * A figure with no source behind it is not shown. The catalogue's rule is
 * that a number appears only when somebody published it, and this is where
 * that rule is enforced for the curated layer.
 */
export function withCuratedProvenance(models: CuratedModel[]): ModelEntry[] {
  return models.map((model) => {
    const provenance = PROVENANCE[model.id];
    const benchmarks: ModelBenchmarks = {};

    for (const [key, value] of Object.entries(model.benchmarks) as [
      BenchmarkKey,
      number | undefined,
    ][]) {
      if (value === undefined) continue;

      const reading = provenance?.benchmarks?.[key];
      if (!reading) {
        // Scripts type-check this module without Vite's `ImportMeta.env`.
        if ((import.meta as { env?: { DEV?: boolean } }).env?.DEV) {
          console.warn(
            `FrontierRadar: ${model.id}.${key} has no source and is not shown.`
          );
        }
        continue;
      }

      benchmarks[key] = {
        value,
        label: reading.label,
        source: model.creator,
        sourceId: provenance.sourceId,
        observedAt: provenance.observedAt,
        method: 'reported',
      };
    }

    return { ...model, benchmarks };
  });
}

/** The figure a store held, whether it wrote a number or a reading. */
function curatedNumbers(benchmarks: ModelEntry['benchmarks'] | CuratedModel['benchmarks']): CuratedModel['benchmarks'] {
  const settled = settledReadings(benchmarks as StoredReadings);
  const numbers: CuratedModel['benchmarks'] = {};
  for (const [key, reading] of Object.entries(settled) as [BenchmarkKey, ModelBenchmarks[BenchmarkKey]][]) {
    const value = measurementValue(reading);
    if (value !== undefined) numbers[key] = value;
  }
  return numbers;
}

/**
 * Re-join provenance onto a curated row that came back from storage.
 *
 * The daily upload used to write the hand-written catalogue as bare numbers.
 * Those rows then replaced the sourced bundled entries, so a lab's figure
 * was labelled as the reader's own and SWE-bench Pro shared a row with
 * SWE-bench Verified. A stored row whose id is curated is joined with the
 * same table the bundled catalogue uses.
 */
export function restoreCuratedProvenance(model: ModelEntry): ModelEntry {
  if (model.isUserAdded || !(model.id in PROVENANCE)) return model;
  const [restored] = withCuratedProvenance([{ ...model, benchmarks: curatedNumbers(model.benchmarks) }]);
  return { ...model, benchmarks: restored.benchmarks };
}
