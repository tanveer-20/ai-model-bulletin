import type { CuratedModel, ModelBenchmarks, ModelEntry } from '../../types/model';
import { CURATED_PROVENANCE } from '../../data/curatedProvenance';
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
        if (import.meta.env?.DEV) {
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
