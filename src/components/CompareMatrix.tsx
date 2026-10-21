import { Fragment } from 'react';
import { ArrowUpRight, Check, X } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { buildCells, buildCompareRows, groupRows } from '../domain/compare/rows';
import { syncState } from '../domain/catalog/legacy';

interface CompareMatrixProps {
  models: ModelEntry[];
  onRemove: (id: string) => void;
  onOpenModel: (id: string) => void;
}

const LINK_LABELS: Record<string, string> = {
  announcement: 'Announcement',
  playground: 'Playground',
  paper: 'Paper',
  openRouter: 'OpenRouter',
  apiDocs: 'API docs',
  huggingFace: 'Hugging Face',
};

/**
 * The comparison, as a table.
 *
 * Attributes run down the side and models run across the top, so every value
 * has somewhere to line up. A value that nobody has published shows as a dash
 * rather than as a zero, and a dash never wins a row.
 */
export const CompareMatrix: React.FC<CompareMatrixProps> = ({ models, onRemove, onOpenModel }) => {
  const rows = buildCompareRows();
  const groups = groupRows(rows);

  return (
    <div
      className="compare-matrix"
      style={{ '--compare-columns': models.length } as React.CSSProperties}
      role="table"
      aria-label="Model comparison"
    >
      <div className="compare-matrix-head" role="row">
        <div className="compare-matrix-corner" role="columnheader">
          <span className="compare-matrix-corner-label">Attribute</span>
        </div>

        {models.map((model) => {
          const state = syncState(model);

          return (
            <div key={model.id} className="compare-matrix-model" role="columnheader">
              <div className="compare-matrix-model-top">
                <span
                  className="compare-matrix-avatar"
                  style={{ backgroundColor: model.creatorLogoColor }}
                  aria-hidden="true"
                >
                  {model.creator.charAt(0)}
                </span>
                <button
                  type="button"
                  className="compare-matrix-remove"
                  onClick={() => onRemove(model.id)}
                  aria-label={`Remove ${model.name} from the comparison`}
                  title="Remove from showdown"
                >
                  <X size={14} />
                </button>
              </div>

              <button
                type="button"
                className="compare-matrix-name"
                onClick={() => onOpenModel(model.id)}
              >
                {model.name}
              </button>

              <span className="compare-matrix-meta">
                {model.creator} · {model.releaseDateFormatted}
              </span>

              <span className={`compare-matrix-state state-${state}`}>
                {state === 'live' ? 'Live' : state === 'cached' ? 'Cached' : 'Curated'}
              </span>
            </div>
          );
        })}
      </div>

      {groups.map((group) => (
        <Fragment key={group.group}>
          <div className="compare-matrix-group" role="row">
            {group.group}
          </div>

          {group.rows.map((row) => {
            const cells = buildCells(row, models);

            return (
              <div key={row.key} className="compare-matrix-row" role="row">
                <div className="compare-matrix-label" role="rowheader">
                  {row.label}
                </div>

                {cells.map((cell, index) => {
                  const model = models[index];

                  return (
                    <div
                      key={`${row.key}-${model.id}`}
                      className={`compare-matrix-cell ${cell.winner ? 'winner' : ''} ${
                        cell.known ? '' : 'unknown'
                      }`}
                      role="cell"
                      title={cell.known ? undefined : row.unknownNote}
                    >
                      {row.kind === 'bar' && cell.fill !== null && (
                        <span className="compare-matrix-bar" aria-hidden="true">
                          <span
                            className="compare-matrix-bar-fill"
                            style={{ width: `${Math.round(cell.fill * 100)}%` }}
                          />
                        </span>
                      )}

                      {row.kind === 'links' ? (
                        <span className="compare-matrix-links">
                          {Object.entries(model.links).map(([key, href]) => (
                            <a
                              key={key}
                              className="compare-matrix-link"
                              href={href}
                              target="_blank"
                              rel="noreferrer"
                            >
                              {LINK_LABELS[key] ?? key}
                              <ArrowUpRight size={11} />
                            </a>
                          ))}
                        </span>
                      ) : (
                        <span className="compare-matrix-value">{cell.text}</span>
                      )}

                      {cell.winner && (
                        <span className="compare-matrix-winner" title="Best in this row">
                          <Check size={11} />
                          best
                        </span>
                      )}
                    </div>
                  );
                })}
              </div>
            );
          })}
        </Fragment>
      ))}
    </div>
  );
};
