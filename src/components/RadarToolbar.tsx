import { useEffect, useRef, useState } from 'react';
import { ChevronDown, LayoutGrid, Search, SlidersHorizontal, Table as TableIcon, X } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import {
  CATEGORY_LABELS,
  DEFAULT_FILTER,
  SORT_LABELS,
  categoryFacets,
  creatorFacets,
  type RadarFilter,
  type SortOption,
} from '../domain/catalog/filter';

interface RadarToolbarProps {
  filter: RadarFilter;
  onFilterChange: (filter: RadarFilter) => void;
  models: ModelEntry[];
  savedIds: string[];
  now: Date;
  viewMode: 'grid' | 'table';
  onViewModeChange: (mode: 'grid' | 'table') => void;
  resultCount: number;
  onOpenPalette?: () => void;
}

/**
 * The reader's controls, in one place.
 *
 * The radar used to stack four bands above the catalogue: a telemetry strip, a
 * search bar, a row of creator chips and a row of category pills. Everything
 * that narrows the catalogue now lives behind one control, and the count
 * beside it says exactly how many releases are showing.
 */
export const RadarToolbar: React.FC<RadarToolbarProps> = ({
  filter,
  onFilterChange,
  models,
  savedIds,
  now,
  viewMode,
  onViewModeChange,
  resultCount,
  onOpenPalette,
}) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const filterButtonRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isOpen) return;

    requestAnimationFrame(() => {
      const firstFocusable = dialogRef.current?.querySelector<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      if (firstFocusable) {
        firstFocusable.focus();
      } else {
        dialogRef.current?.focus();
      }
    });

    const onPointerDown = (event: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        setIsOpen(false);
        requestAnimationFrame(() => {
          filterButtonRef.current?.focus();
        });
      }
    };

    document.addEventListener('mousedown', onPointerDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onPointerDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen]);

  const context = { savedIds, now };
  const categories = categoryFacets(models, context);
  const creators = creatorFacets(models);
  const activeCount =
    (filter.category !== 'all' ? 1 : 0) + (filter.creator !== 'all' ? 1 : 0) + (filter.query ? 1 : 0);

  return (
    <div className="radar-toolbar">
      <div className="radar-search-container">
        <Search size={16} className="radar-search-icon" aria-hidden="true" />
        <input
          type="text"
          className="radar-search-input"
          placeholder="Search models and creators"
          value={filter.query}
          onChange={(event) => onFilterChange({ ...filter, query: event.target.value })}
          aria-label="Search the catalogue"
        />
        {filter.query && (
          <button
            type="button"
            className="radar-search-clear"
            onClick={() => onFilterChange({ ...filter, query: '' })}
            aria-label="Clear the search"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className="radar-filter-wrap" ref={popoverRef}>
        <button
          ref={filterButtonRef}
          type="button"
          className={`radar-filter-button ${activeCount > 0 ? 'active' : ''}`}
          onClick={() => setIsOpen((open) => !open)}
          aria-expanded={isOpen}
          aria-haspopup="true"
        >
          <SlidersHorizontal size={14} />
          <span>Filters</span>
          {activeCount > 0 && <span className="radar-filter-count">{activeCount}</span>}
          <ChevronDown size={13} />
        </button>

        {isOpen && (
          <div
            ref={dialogRef}
            className="radar-popover"
            role="dialog"
            aria-label="Filters"
            tabIndex={-1}
          >
            <div className="radar-popover-section">
              <span className="radar-popover-title">Category</span>
              <div className="radar-popover-list">
                {categories.map((facet) => (
                  <button
                    key={facet.category}
                    type="button"
                    className={`radar-popover-item ${filter.category === facet.category ? 'active' : ''}`}
                    onClick={() => onFilterChange({ ...filter, category: facet.category })}
                  >
                    <span>{CATEGORY_LABELS[facet.category]}</span>
                    <span className="radar-popover-count">{facet.count}</span>
                  </button>
                ))}
              </div>
            </div>

            <div className="radar-popover-section">
              <span className="radar-popover-title">Creator</span>
              <div className="radar-popover-list">
                <button
                  type="button"
                  className={`radar-popover-item ${filter.creator === 'all' ? 'active' : ''}`}
                  onClick={() => onFilterChange({ ...filter, creator: 'all' })}
                >
                  <span>All creators</span>
                  <span className="radar-popover-count">{models.length}</span>
                </button>
                {creators.map((facet) => (
                  <button
                    key={facet.creator}
                    type="button"
                    className={`radar-popover-item ${filter.creator === facet.creator ? 'active' : ''}`}
                    onClick={() => onFilterChange({ ...filter, creator: facet.creator })}
                  >
                    <span className="radar-popover-creator">
                      <span className="provider-dot" style={{ backgroundColor: facet.color }} />
                      {facet.creator}
                    </span>
                    <span className="radar-popover-count">{facet.count}</span>
                  </button>
                ))}
              </div>
            </div>

            {activeCount > 0 && (
              <button
                type="button"
                className="radar-popover-clear"
                onClick={() => onFilterChange({ ...DEFAULT_FILTER, sort: filter.sort })}
              >
                Clear the filters
              </button>
            )}
          </div>
        )}
      </div>

      <select
        className="select-control sort-control"
        value={filter.sort}
        onChange={(event) =>
          onFilterChange({ ...filter, sort: event.target.value as SortOption })
        }
        aria-label="Sort the catalogue"
      >
        {(Object.keys(SORT_LABELS) as SortOption[]).map((option) => (
          <option key={option} value={option}>
            {SORT_LABELS[option]}
          </option>
        ))}
      </select>

      <div className="view-mode-toggle">
        <button
          type="button"
          className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
          onClick={() => onViewModeChange('grid')}
          aria-label="Card view"
          title="Card view"
        >
          <LayoutGrid size={15} />
        </button>
        <button
          type="button"
          className={`view-mode-btn ${viewMode === 'table' ? 'active' : ''}`}
          onClick={() => onViewModeChange('table')}
          aria-label="Table view"
          title="Table view"
        >
          <TableIcon size={15} />
        </button>
      </div>

      {onOpenPalette && (
        <button
          type="button"
          className="radar-palette-btn"
          onClick={onOpenPalette}
          title="Open command palette (Ctrl/Cmd+K)"
        >
          <span>Commands</span>
          <kbd className="radar-palette-kbd">⌘K</kbd>
        </button>
      )}

      <span className="radar-count">
        <strong>{resultCount}</strong>
        {resultCount === models.length ? ' releases' : ` of ${models.length} releases`}
      </span>
    </div>
  );
};
