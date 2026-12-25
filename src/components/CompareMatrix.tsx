import { ArrowUpRight, X } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import type { BenchmarkKey } from '../domain/types';
import { buildCells, buildCompareRows, groupRows, type CompareRow } from '../domain/compare/rows';
import {
  effortOf,
  isPadding,
  modalityLabel,
  priceOf,
  releaseDay,
  scoresOf,
  shortDate,
} from '../domain/catalog/present';
import { provenanceNote } from '../domain/measurements';
import { ModelLogo } from './BrandMark';
import { keepFocus } from '../services/focus';

interface CompareMatrixProps {
  models: ModelEntry[];
  onRemove: (id: string) => void;
  onOpenModel: (id: string) => void;
}

const LINK_LABELS: Record<string, string> = {
  announcement: 'Announcement',
  playground: 'Try it',
  paper: 'Paper',
  openRouter: 'OpenRouter',
  apiDocs: 'API docs',
  huggingFace: 'Hugging Face',
};

/** The column heads already say these. */
const IN_THE_HEAD = new Set(['creator', 'released', 'source']);

const LABELS: Record<string, string> = {
  stance: 'Where it stands',
  priceIn: 'Input, per 1M tokens',
  priceOut: 'Output, per 1M tokens',
  maxOutput: 'Longest answer, tokens',
  modality: 'Works with',
  license: 'Licence',
  strengths: 'Good for',
  speed: 'Output speed, tokens/s',
};

/** Which reading a benchmark row shows, for its source and its effort. */
const READINGS: Record<string, BenchmarkKey> = {
  sweBenchVerified: 'sweBench',
  sweBenchPro: 'sweBench',
  sweBenchOther: 'sweBench',
  math500: 'math500',
  gpqa: 'gpqaDiamond',
  mmluPro: 'mmluPro',
  elo: 'chatbotArenaElo',
  speed: 'tokensPerSecond',
};
const NOT_PERCENT = new Set(['elo', 'speed']);

const sweBenchOf = (model: ModelEntry) => scoresOf(model).find((score) => score.key === 'sweBench');

/** A score whose source did not say which SWE-bench it ran gets a row of its own. */
const UNSTATED_SWE_BENCH: CompareRow = {
  key: 'sweBenchOther',
  group: 'Benchmarks',
  label: 'SWE-bench',
  kind: 'bar',
  higherIsBetter: true,
  value: (model) => {
    const score = sweBenchOf(model);
    return score && !/^SWE-bench (Verified|Pro)/.test(score.reading.label ?? '') ? score.value : null;
  },
};

/** The domain's rows, with nothing in them that nobody published. */
function honest(row: CompareRow): CompareRow {
  const value = (model: ModelEntry) => {
    if (isPadding(row.key, model)) return null;
    if (row.key === 'priceIn' || row.key === 'priceOut') {
      const price = priceOf(model);
      if (price.kind === 'none') return null;
      return price.kind === 'free' ? 0 : row.key === 'priceIn' ? price.input : price.output;
    }
    if (row.key === 'modality') return modalityLabel(model.specs.modality);
    const known = row.value(model);
    return row.kind === 'number' && known === 0 ? null : known;
  };
  const isPercent = row.kind === 'bar' && !NOT_PERCENT.has(row.key);
  return {
    ...row,
    label: LABELS[row.key] ?? row.label,
    value,
    ...(isPercent && { scaleTo: 100, format: (number: number) => `${number}%` }),
    ...(row.kind === 'price' && { format: (number: number) => (number === 0 ? 'Free' : row.format!(number)) }),
  };
}

const GROUPS = groupRows(
  buildCompareRows()
    .filter((row) => !IN_THE_HEAD.has(row.key))
    .flatMap((row) => (row.key === 'sweBenchPro' ? [row, UNSTATED_SWE_BENCH] : [row]))
    .map(honest)
);

/** Long text needs the full width of a phone; a number does not. */
const isWordy = (row: CompareRow) => row.kind === 'text' || row.kind === 'links';

function Links({ model }: { model: ModelEntry }) {
  return Object.entries(model.links ?? {}).flatMap(([key, href]) =>
    href
      ? [
          <a key={key} href={href} target="_blank" rel="noreferrer">
            {LINK_LABELS[key] ?? key}
            <ArrowUpRight aria-hidden="true" />
          </a>,
        ]
      : []
  );
}

/**
 * The comparison, as a table: attributes down the side, releases across the
 * top, so every value has somewhere to line up. An unpublished value says so
 * and never wins. A row that nobody published anything for is named in one
 * line at the end of its group instead of being drawn empty.
 */
export const CompareMatrix: React.FC<CompareMatrixProps> = ({ models, onRemove, onOpenModel }) => {
  const now = new Date();
  const hasLinks = (model: ModelEntry) => Object.values(model.links ?? {}).some(Boolean);

  return (
    <div
      className="matrix"
      role="table"
      aria-label="Model comparison"
      style={{ '--columns': models.length } as React.CSSProperties}
    >
      <div className="matrix-row matrix-head" role="row">
        <div className="matrix-corner" role="columnheader">
          <span className="vh">Attribute</span>
        </div>
        {models.map((model) => {
          const day = releaseDay(model);
          return (
            <div key={model.id} className="compare-col" role="columnheader">
              <div className="compare-top">
                <ModelLogo model={model} className="compare-logo" />
                <button
                  type="button"
                  className="icon-btn compare-remove"
                  onClick={(event) => {
                    keepFocus(event.currentTarget, '.compare-remove');
                    onRemove(model.id);
                  }}
                  aria-label={`Remove ${model.name} from the comparison`}
                  title="Remove"
                >
                  <X aria-hidden="true" />
                </button>
              </div>
              <button type="button" className="compare-name" onClick={() => onOpenModel(model.id)}>
                {model.name}
              </button>
              <p>
                {model.creator}
                {day && `, ${shortDate(day, now)}`}
              </p>
            </div>
          );
        })}
      </div>

      {GROUPS.map(({ group, rows }) => {
        const drawn = rows.map((row) => ({ row, cells: buildCells(row, models) }));
        const isKnown = ({ row, cells }: (typeof drawn)[number]) =>
          row.kind === 'links' ? models.some(hasLinks) : cells.some((cell) => cell.known);
        const published = drawn.filter(isKnown);
        const unpublished = drawn.filter((entry) => !isKnown(entry) && entry.row.key !== UNSTATED_SWE_BENCH.key);
        if (published.length === 0 && group !== 'Benchmarks') return null;

        return (
          <div key={group} className="matrix-group" role="rowgroup">
            <div role="row">
              <h2 role="rowheader">{group === 'Use' ? 'Using it' : group}</h2>
            </div>
            {published.map(({ row, cells }) => (
              <div key={row.key} className={`matrix-row ${isWordy(row) ? 'is-wordy' : ''}`} role="row">
                <div className="matrix-label" role="rowheader">
                  {row.label}
                </div>
                {cells.map((cell, index) => {
                  const model = models[index];
                  const reading = READINGS[row.key] && model.benchmarks[READINGS[row.key]];
                  const effort = cell.known && reading ? effortOf(reading) : null;
                  return (
                    <div
                      key={model.id}
                      className={`matrix-cell ${cell.winner ? 'is-best' : ''}`}
                      role="cell"
                      title={cell.known && reading ? provenanceNote(reading) : undefined}
                    >
                      {isWordy(row) && (
                        <span className="matrix-whose" aria-hidden="true">
                          {model.name}
                        </span>
                      )}
                      {row.kind === 'links' && hasLinks(model) ? (
                        <span className="matrix-links">
                          <Links model={model} />
                        </span>
                      ) : !cell.known ? (
                        <span className="none">Not published</span>
                      ) : row.key === 'strengths' ? (
                        <ul>
                          {model.bestFor.map((use) => (
                            <li key={use}>{use}</li>
                          ))}
                        </ul>
                      ) : (
                        <span className="matrix-value">{cell.text}</span>
                      )}
                      {cell.winner && <span className="matrix-best">Best</span>}
                      {effort && <small>{effort} effort</small>}
                      {cell.fill !== null && !NOT_PERCENT.has(row.key) && (
                        <span className="bar" aria-hidden="true">
                          <i style={{ '--v': cell.fill * 100 } as React.CSSProperties} />
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            ))}
            {unpublished.length > 0 && (
              <div role="row">
                <p className="matrix-gap" role="cell">
                  Not published for {models.length === 1 ? 'this release' : 'any of these'}:{' '}
                  {unpublished.map(({ row }) => row.label).join('; ')}.
                </p>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
};
