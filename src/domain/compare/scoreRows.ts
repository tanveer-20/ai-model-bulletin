import type { ModelEntry } from '../../types/model';
import {
  clearWinner,
  isReported,
  scoreGroups,
  sharedSetting,
  type ScoreGroup,
  type ScoreLine,
} from '../scores/present';
import { BENCHMARKS } from '../scores/types';

export interface ScoreCell {
  group: ScoreGroup;
  /** The result being compared. */
  line: ScoreLine;
  /** The release's results at other settings. */
  others: ScoreLine[];
  isBest: boolean;
}

export interface ScoreRow {
  id: ScoreGroup['id'];
  name: string;
  /** One cell per release, null where nothing was published. */
  cells: (ScoreCell | null)[];
}

/** The index and Arena rate a release as a whole, so they compare whatever effort it was run at. */
const isOverall = (id: ScoreGroup['id']) => id === 'index' || id === 'arena';

/**
 * The benchmark rows of a comparison.
 *
 * A single benchmark is compared at the highest setting its releases share.
 * Where they share none, the scores are shown and nobody is called best.
 */
export function buildScoreRows(models: ModelEntry[]): { rows: ScoreRow[]; missing: string[] } {
  const perModel = models.map((model) => scoreGroups(model));
  const ids = [...new Set([...BENCHMARKS.map(({ id }) => id), ...perModel.flat().map(({ id }) => id)])];

  const rows = ids.flatMap((id): ScoreRow[] => {
    const groups = perModel.map((all) => all.find((group) => group.id === id));
    const published = groups.filter((group): group is ScoreGroup => group !== undefined);
    if (published.length === 0) return [];

    const shared = isOverall(id) ? undefined : sharedSetting(published);
    const lines = groups.map((group) =>
      shared ? group?.lines.find((line) => line.setting === shared.setting) : group?.lines[0]
    );
    const best = isOverall(id) || shared ? clearWinner(lines) : null;

    return [
      {
        id,
        name: isReported({ id }) ? `${published[0].name}, reported by the lab` : published[0].name,
        cells: groups.map((group, index) => {
          const line = lines[index];
          if (!group || !line) return null;
          return { group, line, others: group.lines.filter((other) => other !== line), isBest: index === best };
        }),
      },
    ];
  });

  const shown = new Set(rows.map(({ id }) => id));
  return { rows, missing: BENCHMARKS.filter(({ id }) => !shown.has(id)).map(({ name }) => name) };
}
