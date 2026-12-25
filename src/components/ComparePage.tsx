import { useMemo, useRef, useState } from 'react';
import { Check, Plus, Search } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { buildShowdownPresets } from '../domain/compare/presets';
import { orderReleases } from '../domain/catalog/order';
import { ModelLogo } from './BrandMark';
import { CompareMatrix } from './CompareMatrix';
import './ComparePage.css';

interface ComparePageProps {
  allModels: ModelEntry[];
  comparingIds: string[];
  onToggleCompare: (id: string) => void;
  /** Compare exactly these releases. */
  onStage: (ids: string[]) => void;
  onOpenModel: (id: string) => void;
}

const MOST = 3;

interface PickerProps {
  id: string;
  allModels: ModelEntry[];
  chosen: string[];
  onToggle: (id: string) => void;
  onDone: () => void;
}

/** Every release with its logo. Press to add, press again to take away. */
function Picker({ id, allModels, chosen, onToggle, onDone }: PickerProps) {
  const [query, setQuery] = useState('');
  const newest = useMemo(() => orderReleases(allModels, { key: 'date', direction: 'desc' }), [allModels]);
  const wanted = query.trim().toLowerCase();
  const found = newest.filter((model) => `${model.name} ${model.creator}`.toLowerCase().includes(wanted));
  const isFull = chosen.length >= MOST;

  return (
    <section
      id={id}
      className="picker"
      aria-label="Choose releases"
      onKeyDown={(event) => event.key === 'Escape' && onDone()}
    >
      <div className="picker-head">
        <label className="picker-search">
          <Search aria-hidden="true" />
          <input
            className="input"
            type="search"
            autoFocus
            autoComplete="off"
            spellCheck={false}
            placeholder="Models or labs"
            aria-label="Search releases to add to comparison"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <button type="button" className="btn btn-main" onClick={onDone}>
          Done
        </button>
      </div>
      <p className="picker-note" role="status">
        {isFull
          ? 'That is three, the most that fit side by side. Remove one to swap it.'
          : `${chosen.length} of ${MOST} chosen.`}
      </p>
      {found.length > 0 ? (
        <ul className="picker-list">
          {found.map((model) => {
            const isChosen = chosen.includes(model.id);
            return (
              <li key={model.id}>
                <button
                  type="button"
                  aria-pressed={isChosen}
                  disabled={isFull && !isChosen}
                  onClick={() => onToggle(model.id)}
                >
                  <ModelLogo model={model} />
                  <span>
                    <b>{model.name}</b>
                    <small>{model.creator}</small>
                  </span>
                  {isChosen && <Check aria-hidden="true" />}
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="picker-none">Nothing in the catalogue matches “{query.trim()}”.</p>
      )}
    </section>
  );
}

export const ComparePage: React.FC<ComparePageProps> = ({
  allModels,
  comparingIds,
  onToggleCompare,
  onStage,
  onOpenModel,
}) => {
  const [isPicking, setIsPicking] = useState(false);
  const opener = useRef<HTMLButtonElement>(null);

  // Columns stand in the order they were chosen.
  const selected = useMemo(
    () => comparingIds.flatMap((id) => allModels.find((model) => model.id === id) ?? []),
    [allModels, comparingIds]
  );
  const presets = useMemo(() => buildShowdownPresets(allModels), [allModels]);

  const isStaged = (ids: string[]) =>
    ids.length === comparingIds.length && ids.every((id) => comparingIds.includes(id));

  const stage = (ids: string[]) => {
    onStage(ids);
    setIsPicking(false);
  };

  const closePicker = () => {
    setIsPicking(false);
    opener.current?.focus();
  };

  return (
    <div className="page compare">
      <header className="page-head">
        <div>
          <h1>Model Showdown</h1>
          <p>Up to three releases side by side: price, context and every published score.</p>
        </div>
        <div className="compare-tools">
          <button
            ref={opener}
            type="button"
            className="btn btn-main"
            aria-expanded={isPicking}
            aria-controls="compare-picker"
            onClick={() => setIsPicking(!isPicking)}
          >
            {selected.length < MOST && <Plus aria-hidden="true" />}
            {selected.length === 0 ? 'Choose releases' : selected.length < MOST ? 'Add a release' : 'Change releases'}
          </button>
          {selected.length > 0 && (
            <button
              type="button"
              className="btn"
              onClick={() => {
                onStage([]);
                opener.current?.focus();
              }}
            >
              Clear
            </button>
          )}
        </div>
      </header>

      <div className="pills" role="group" aria-label="Ready-made comparisons">
        {presets.map(({ id, label, modelIds }) => (
          <button
            key={id}
            type="button"
            className="pill pill-btn"
            aria-pressed={modelIds.length > 0 && isStaged(modelIds)}
            disabled={modelIds.length === 0}
            onClick={() => stage(modelIds)}
          >
            {label}
          </button>
        ))}
      </div>

      {isPicking && (
        <Picker
          id="compare-picker"
          allModels={allModels}
          chosen={selected.map((model) => model.id)}
          onToggle={onToggleCompare}
          onDone={closePicker}
        />
      )}

      {selected.length > 0 ? (
        <CompareMatrix models={selected} onRemove={onToggleCompare} onOpenModel={onOpenModel} />
      ) : (
        !isPicking && (
          <div className="empty">
            <h2>Nothing to compare yet</h2>
            <p>Choose up to three releases, or start from one of the ready-made comparisons above.</p>
          </div>
        )
      )}
    </div>
  );
};
