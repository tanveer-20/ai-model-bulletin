import { useState, useMemo } from 'react';
import {
  Search,
  X,
  RefreshCw,
  Sun,
  Moon,
  Plus,
  Star,
  GitCompare,
  Check,
  ArrowRight
} from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';
import { formatTokenPrice, formatPublishedPricePair, formatContextWindow } from '../utils/formatters';
import { syncState } from '../domain/catalog/legacy';
import {
  applyFilter,
  DEFAULT_FILTER,
  type RadarFilter,
} from '../domain/catalog/filter';
import { catalogueStatus, showsFreshnessBadge } from '../domain/catalog/status';
import {
  BENCHMARK_COLUMNS,
  columnsWithValues,
  hiddenColumnsNote
} from '../domain/catalog/columns';
import { displayName } from '../domain/catalog/legacy';
import { MeasurementValue } from './MeasurementValue';
import { RadarToolbar } from './RadarToolbar';
import './RadarToolbar.css';

type ViewMode = 'grid' | 'table';

interface ModelsPageProps {
  allModels: ModelEntry[];
  userData: UserPersonalData;
  isSyncing: boolean;
  lastSyncTime: string;
  onOpenModel: (id: string) => void;
  onRunSync: () => void;
  onToggleBookmark: (id: string) => void;
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  onOpenAddModal: () => void;
  comparingIds?: string[];
  onToggleCompare?: (id: string) => void;
  onNavigateToCompare?: () => void;
  onOpenPalette?: () => void;
}

export const ModelsPage: React.FC<ModelsPageProps> = ({
  allModels,
  userData,
  isSyncing,
  lastSyncTime,
  onOpenModel,
  onRunSync,
  onToggleBookmark,
  theme,
  setTheme,
  onOpenAddModal,
  comparingIds = [],
  onToggleCompare,
  onNavigateToCompare,
  onOpenPalette,
}) => {
  const [filter, setFilter] = useState<RadarFilter>(DEFAULT_FILTER);
  // The table is the better surface for a wide screen: it aligns the values,
  // and it can hide the columns that have nothing in them. The cards are the
  // mobile surface. An explicit choice by the reader sticks.
  const [viewMode, setViewMode] = useState<ViewMode>(() =>
    typeof window !== 'undefined' && window.matchMedia('(min-width: 900px)').matches
      ? 'table'
      : 'grid'
  );
  const [displayLimit, setDisplayLimit] = useState(60);

  // The state of the catalogue, said once at the top of the list.
  const catalogue = useMemo(
    () => catalogueStatus(allModels, lastSyncTime),
    [allModels, lastSyncTime]
  );

  // Filtering & Sorting — the rules live in the domain layer, so they are the
  // same rules the facet counts are computed from.
  const filteredModels = useMemo(
    () =>
      applyFilter(allModels, filter, {
        savedIds: userData.bookmarks,
        now: new Date(),
      }),
    [allModels, filter, userData.bookmarks]
  );

  // The benchmark columns worth showing. The rule is computed on the reader's
  // filtered list, not on the slice a sort or a scroll dictates; a sort
  // cannot hide the data.
  const shownColumns = useMemo(() => {
    const withValues = columnsWithValues(
      filteredModels,
      BENCHMARK_COLUMNS.map((column) => column.key)
    );
    return BENCHMARK_COLUMNS.filter((column) => withValues.includes(column.key));
  }, [filteredModels]);

  const hiddenColumns = useMemo(
    () => BENCHMARK_COLUMNS.filter((column) => !shownColumns.includes(column)),
    [shownColumns]
  );

  const getDaysAgo = (dateStr: string) => {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return `${diff}d ago`;
  };

  const stagedForCompare = allModels.filter((m) => comparingIds.includes(m.id));

  return (
    <div className="feed-page">
      {/* Feed Header */}
      <div className="feed-header">
        <div>
          <div className="u-flex u-items-center" style={{ gap: '0.6rem' }}>
            <h1 className="u-text-4xl u-heavy u-ls-tighter">
              Frontier Radar
            </h1>
          </div>
          <p className="u-muted" style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
            {allModels.length} models · {catalogue.label}
          </p>
        </div>

        <div className="topbar-actions">
          {comparingIds.length > 0 && onNavigateToCompare && (
            <button
              type="button"
              className="topbar-compare-badge"
              onClick={onNavigateToCompare}
              title="Open comparison showdown"
            >
              <GitCompare size={14} />
              <span>Showdown ({comparingIds.length}/3)</span>
            </button>
          )}

          <button
            type="button"
            className="action-icon-btn"
            onClick={onRunSync}
            title="Sync latest drops"
            aria-label="Sync latest drops"
          >
            <RefreshCw size={16} className={isSyncing ? 'spin-animation' : ''} />
          </button>
          <button
            type="button"
            className="action-icon-btn"
            onClick={onOpenAddModal}
            title="Add custom model"
            aria-label="Add custom model"
          >
            <Plus size={16} />
          </button>
          <button
            type="button"
            className="action-icon-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Toggle color theme"
            aria-label="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>

      {/* One row of controls: search, filters, sort, view, and the count. */}
      <RadarToolbar
        filter={filter}
        onFilterChange={(next) => {
          setFilter(next);
          setDisplayLimit(60);
        }}
        models={allModels}
        savedIds={userData.bookmarks}
        now={new Date()}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        resultCount={filteredModels.length}
        onOpenPalette={onOpenPalette}
      />

      {/* ====================================================================
          View 1: Grid View (Rich Intelligence Cards)
          ==================================================================== */}
      {viewMode === 'grid' && (
        <div className="model-intel-grid">
          {filteredModels.slice(0, displayLimit).map((model, idx) => {
            const isComparing = comparingIds.includes(model.id);
            const isBookmarked = userData.bookmarks.includes(model.id);

            return (
              <div
                key={model.id}
                data-release-id={model.id}
                className={`model-intel-card animate-fade-in ${isComparing ? 'is-comparing' : ''}`}
                style={{ animationDelay: `${(idx % 12) * 35}ms` }}
              >
                {/* Card Top: Creator + Recency + Badge */}
                <div className="model-card-top">
                  <div className="model-card-creator-pill">
                    <span
                      className="provider-dot"
                      style={{ backgroundColor: model.creatorLogoColor }}
                    />
                    <span>{model.creator}</span>
                  </div>

                  <div className="model-card-badges">
                    <span className="u-text-xs u-muted">
                      {getDaysAgo(model.releaseDate)}
                    </span>
                    {/* The catalogue's state is stated once, at the top of the
                        list. A badge on every card would say the same thing
                        forty-eight times. */}
                    {showsFreshnessBadge(model, catalogue.state) && (
                      <span className="tag-badge new u-text-xs"  style={{ padding: '2px 7px' }}>
                        {syncState(model) === 'live' ? 'Live' : 'Cached'}
                      </span>
                    )}
                    {model.badge && !model.id.startsWith('synced-') && (
                      <span className="tag-badge badge-pill u-text-xs"  style={{ padding: '2px 7px' }}>
                        {model.badge}
                      </span>
                    )}
                  </div>
                </div>

                {/* Card Main: Title + Architecture + Headline */}
                <div className="model-card-main">
                  <div className="model-card-title-row">
                    {/* The name is the card's real control. The card itself
                        is only a mouse convenience, so a keyboard user has
                        the same path to the details. */}
                    <h3 className="model-card-name">
                      <button type="button" className="model-card-open" onClick={() => onOpenModel(model.id)}>
                        {displayName(model)}
                      </button>
                    </h3>
                  </div>

                  {model.headline && <p className="model-card-headline">{model.headline}</p>}

                  <div className="u-flex u-items-center u-gap-6px u-wrap" style={{ marginTop: '2px' }}>
                    <span className="u-text-xs u-muted">
                      {model.specs.architecture}
                    </span>
                    <span className="u-text-xs u-muted">•</span>
                    <span className="u-text-xs u-muted">
                      {model.specs.license}
                    </span>
                  </div>
                </div>

                {/* The figures this release has. A cell with nothing in it is
                    left out: a row of dashes is not information. */}
                <div className="model-telemetry-matrix">
                  {[
                    { key: 'sweBench' as const, label: 'SWE', format: (value: number) => `${value}%` },
                    { key: 'gpqaDiamond' as const, label: 'GPQA', format: (value: number) => `${value}%` },
                    { key: 'chatbotArenaElo' as const, label: 'Elo' },
                    { key: 'tokensPerSecond' as const, label: 'Speed', format: (value: number) => `${value} t/s` },
                  ].map((cell) =>
                    model.benchmarks[cell.key] ? (
                      <div key={cell.key} className="telemetry-cell">
                        <span className="telemetry-cell-label">{cell.label}</span>
                        <MeasurementValue
                          measurement={model.benchmarks[cell.key]}
                          format={cell.format}
                          className="telemetry-cell-value mono tabular-nums"
                        />
                      </div>
                    ) : null
                  )}

                  <div className="telemetry-cell">
                    <span className="telemetry-cell-label">Context</span>
                    <span className="telemetry-cell-value mono tabular-nums">
                      {formatContextWindow(model.specs.contextWindowTokens)}
                    </span>
                  </div>

                  <div className="telemetry-cell">
                    <span className="telemetry-cell-label">1M In/Out</span>
                    <span
                      className="telemetry-cell-value mono tabular-nums u-text-sm"
                       style={{ color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'inherit' }}
                      title={
                        model.pricing.isFreeTier
                          ? 'Free endpoint'
                          : model.pricing.inputPer1M === null || model.pricing.outputPer1M === null
                            ? 'No published price for this release.'
                            : `$${formatTokenPrice(model.pricing.inputPer1M)} Input / $${formatTokenPrice(model.pricing.outputPer1M)} Output per 1M tokens`
                      }
                    >
                      {model.pricing.isFreeTier
                        ? 'Free'
                        : formatPublishedPricePair(model.pricing.inputPer1M, model.pricing.outputPer1M, '/')}
                    </span>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="model-card-footer">
                  <div className="card-action-group">
                    {onToggleCompare && (
                      <button
                        type="button"
                        className={`card-compare-btn ${isComparing ? 'active' : ''}`}
                        onClick={() => onToggleCompare(model.id)}
                        title={isComparing ? 'Remove from comparison' : 'Add to side-by-side comparison'}
                      >
                        {isComparing ? (
                          <>
                            <Check size={12} />
                            <span>Comparing</span>
                          </>
                        ) : (
                          <>
                            <GitCompare size={12} />
                            <span>Compare</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      className={`card-star-btn ${isBookmarked ? 'bookmarked' : ''}`}
                      onClick={() => onToggleBookmark(model.id)}
                      title={isBookmarked ? 'Remove bookmark' : 'Bookmark model'}
                      aria-label={isBookmarked ? `Remove bookmark for ${model.name}` : `Bookmark ${model.name}`}
                    >
                      <Star
                        size={13}
                        style={{
                          fill: isBookmarked ? 'var(--accent-amber)' : 'none',
                        }}
                      />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ====================================================================
          View 2: Table View (Dense Terminal Matrix)
          ==================================================================== */}
      {viewMode === 'table' && (
        <div className="telemetry-table-wrapper">
          {/* The columns that were left out, and why — said before the list,
              not as a footnote after it. */}
          {hiddenColumnsNote(hiddenColumns, filteredModels) && (
            <p className="u-text-xs u-muted" style={{ padding: '0 0.25rem 0.5rem' }}>
              {hiddenColumnsNote(hiddenColumns, filteredModels)}
            </p>
          )}
          <table className="telemetry-table">
            <thead>
              <tr>
                <th className="u-center-text" style={{ width: '40px' }}>Compare</th>
                <th>Model</th>
                <th>Creator</th>
                {shownColumns.map((column) => (
                  <th key={column.key}>{column.label}</th>
                ))}
                <th>Context</th>
                <th>Pricing (In / Out)</th>
                <th style={{ textAlign: 'right' }}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredModels.slice(0, displayLimit).map((model) => {
                const isComparing = comparingIds.includes(model.id);
                const isBookmarked = userData.bookmarks.includes(model.id);

                return (
                  <tr
                    key={model.id}
                    data-release-id={model.id}
                    onClick={() => onOpenModel(model.id)}
                    className="u-cursor-pointer"
                  >
                    {/* Compare Checkbox */}
                    <td
                      className="u-center-text"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onToggleCompare) onToggleCompare(model.id);
                      }}
                    >
                      <button
                        className={`card-compare-btn ${isComparing ? 'active' : ''}`}
                        style={{ padding: '4px 7px' }}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (onToggleCompare) onToggleCompare(model.id);
                        }}
                        aria-label={
                          isComparing
                            ? `Remove ${displayName(model)} from the comparison`
                            : `Add ${displayName(model)} to the comparison`
                        }
                      >
                        {isComparing ? <Check size={12} /> : <GitCompare size={12} />}
                      </button>
                    </td>

                    {/* Model Name */}
                    <td>
                      <div className="u-flex u-column" style={{ gap: '2px' }}>
                        <span className="u-bold u-primary">
                          <button
                            type="button"
                            className="model-card-open"
                            onClick={(e) => {
                              e.stopPropagation();
                              onOpenModel(model.id);
                            }}
                          >
                            {displayName(model)}
                          </button>
                        </span>
                        {showsFreshnessBadge(model, catalogue.state) ? (
                          <span className="u-text-xs" style={{ color: 'var(--accent-blue)' }}>
                            {syncState(model) === 'live' ? 'Live' : 'Cached'}
                          </span>
                        ) : model.badge && !model.id.startsWith('synced-') ? (
                          <span className="u-text-xs u-muted">{model.badge}</span>
                        ) : null}
                      </div>
                    </td>

                    {/* Creator */}
                    <td>
                      <div className="u-flex u-items-center u-gap-6px">
                        <span
                          className="provider-dot"
                          style={{ backgroundColor: model.creatorLogoColor }}
                        />
                        <span className="u-secondary">{model.creator}</span>
                      </div>
                    </td>

                    {shownColumns.map((column) => (
                      <td key={column.key}>
                        <MeasurementValue
                          measurement={model.benchmarks[column.key]}
                          format={(value) =>
                            column.key === 'chatbotArenaElo'
                              ? value
                              : column.key === 'tokensPerSecond'
                                ? `${value} t/s`
                                : `${value}%`
                          }
                          className="mono tabular-nums u-bold"
                        />
                      </td>
                    ))}

                    {/* Context */}
                    <td>
                      <span className="mono tabular-nums u-secondary" >
                        {formatContextWindow(model.specs.contextWindowTokens)}
                      </span>
                    </td>

                    {/* Pricing */}
                    <td>
                      <span
                        className="mono tabular-nums"
                        style={{
                          color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'var(--text-secondary)',
                          fontWeight: model.pricing.isFreeTier ? 700 : 500,
                        }}
                        title={
                          model.pricing.isFreeTier
                            ? 'Free endpoint'
                            : model.pricing.inputPer1M === null || model.pricing.outputPer1M === null
                              ? 'No published price for this release.'
                              : `$${formatTokenPrice(model.pricing.inputPer1M)} Input / $${formatTokenPrice(model.pricing.outputPer1M)} Output per 1M tokens`
                        }
                      >
                        {model.pricing.isFreeTier
                          ? 'Free Tier'
                          : formatPublishedPricePair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}
                      </span>
                    </td>

                    {/* Actions */}
                    <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <div className="u-inline-flex u-items-center u-gap-6px">
                        <button
                          className={`card-star-btn ${isBookmarked ? 'bookmarked' : ''}`}
                          onClick={() => onToggleBookmark(model.id)}
                          title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                          aria-label={isBookmarked ? `Remove bookmark for ${model.name}` : `Bookmark ${model.name}`}
                        >
                          <Star
                            size={12}
                            style={{
                              fill: isBookmarked ? 'var(--accent-amber)' : 'none',
                            }}
                          />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* Load More Button */}
      {displayLimit < filteredModels.length && (
        <div className="u-center-text u-mt-4" style={{ paddingBottom: '2rem' }}>
          <button
            className="pill-btn u-text-s u-semibold"
            onClick={() => setDisplayLimit((prev) => prev + 60)}
             style={{ padding: '0.65rem 2rem', background: 'var(--bg-secondary)', border: '1px solid var(--border-strong)' }}
          >
            Load Next Batch ({filteredModels.length - displayLimit} more releases)
          </button>
        </div>
      )}

      {/* Empty State */}
      {filteredModels.length === 0 && (
        <div className="empty-state u-center-text"  style={{ padding: '3.5rem 1.5rem' }}>
          {filter.category === 'saved' ? (
            <>
              <Star
                size={36}
                className="u-amber" style={{ margin: '0 auto 0.75rem', fill: 'var(--accent-amber)' }}
              />
              <h3 className="u-text-xl u-heavy" style={{ marginBottom: '0.35rem' }}>
                No bookmarked releases yet
              </h3>
              <p
                className="u-text-s u-muted u-mx-auto u-lh-15" style={{ maxWidth: '360px' }}
              >
                Click the star on any model card in the radar to save it for quick lookup and benchmark tracking.
              </p>
            </>
          ) : (
            <>
              <Search size={36} className="u-muted" style={{ margin: '0 auto 0.75rem' }} />
              <h3 className="u-text-xl u-heavy" style={{ marginBottom: '0.35rem' }}>
                No matching models found
              </h3>
              <p className="u-text-s u-muted">
                Try a different search, or clear the filters to see the whole catalogue.
              </p>
              <button
                className="btn-secondary u-mt-4"
                onClick={() => {
                  setFilter({ ...DEFAULT_FILTER, sort: filter.sort });
                }}
              >
                Reset Filters
              </button>
            </>
          )}
        </div>
      )}

      {/* Floating Compare Dock (Appears when 1+ models staged) */}
      {stagedForCompare.length > 0 && onNavigateToCompare && (
        <div className="floating-compare-tray">
          <div className="compare-tray-chips hide-scrollbar">
            <span className="u-text-xs u-muted u-uppercase u-bold" style={{ marginRight: '4px' }}>
              Staged ({stagedForCompare.length}/3):
            </span>
            {stagedForCompare.map((m) => (
              <span key={m.id} className="compare-tray-chip">
                <span className="provider-dot" style={{ backgroundColor: m.creatorLogoColor }} />
                <span>{m.name}</span>
                {onToggleCompare && (
                  <button
                    type="button"
                    className="compare-tray-chip-remove"
                    aria-label={`Remove ${m.name} from comparison`}
                    onClick={() => onToggleCompare(m.id)}
                    title="Remove"
                  >
                    <X size={12} />
                  </button>
                )}
              </span>
            ))}
          </div>

          <div className="compare-tray-actions">
            <button
              className="btn-primary u-gap-6px"
              onClick={onNavigateToCompare}
               style={{ fontSize: '0.78rem', padding: '6px 14px' }}
            >
              <span>Showdown</span>
              <ArrowRight size={13} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
