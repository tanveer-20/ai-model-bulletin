import { useState, useMemo } from 'react';
import {
  Search,
  X,
  RefreshCw,
  Sun,
  Moon,
  Plus,
  ChevronRight,
  Sparkles,
  Star,
  GitCompare,
  LayoutGrid,
  Table as TableIcon,
  Check,
  Zap,
  Award,
  Layers,
  ArrowRight
} from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';
import { formatTokenPrice, formatPricingPair, formatContextWindow } from '../utils/formatters';
import { syncState } from '../domain/catalog/legacy';

type CategoryFilter = 'all' | 'new-drops' | 'saved' | 'frontier' | 'open-weight' | 'reasoning' | 'coding' | 'multimodal' | 'azure';
type SortOption = 'latest' | 'sweBench' | 'elo' | 'oldest' | 'price' | 'context';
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
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [selectedCreator, setSelectedCreator] = useState<string>('all');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [displayLimit, setDisplayLimit] = useState(36);

  // Compute live telemetry metrics
  const telemetryKpis = useMemo(() => {
    let topSwe = { score: 0, model: '' };
    let topElo = { score: 0, model: '' };
    let topOpenWeight = { score: 0, model: '' };
    let freeTierCount = 0;

    allModels.forEach((m) => {
      if (m.pricing.isFreeTier) freeTierCount++;

      const swe = m.benchmarks.sweBench || 0;
      if (swe > topSwe.score) {
        topSwe = { score: swe, model: m.name };
      }

      const elo = m.benchmarks.chatbotArenaElo || 0;
      if (elo > topElo.score) {
        topElo = { score: elo, model: m.name };
      }

      if (m.categories.includes('open-weight')) {
        const bench = m.benchmarks.sweBench || m.benchmarks.math500 || 0;
        if (bench > topOpenWeight.score) {
          topOpenWeight = { score: bench, model: m.name };
        }
      }
    });

    return { topSwe, topElo, topOpenWeight, freeTierCount };
  }, [allModels]);

  // Unique creators list with counts and colors
  const creatorList = useMemo(() => {
    const map = new Map<string, { count: number; color: string }>();
    allModels.forEach((m) => {
      const cur = map.get(m.creator) || { count: 0, color: m.creatorLogoColor };
      cur.count++;
      map.set(m.creator, cur);
    });
    return Array.from(map.entries())
      .map(([creator, info]) => ({ creator, count: info.count, color: info.color }))
      .sort((a, b) => b.count - a.count);
  }, [allModels]);

  // Category counts
  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: allModels.length,
      'new-drops': allModels.filter((m) => m.isNew).length,
      saved: userData.bookmarks.length,
      azure: allModels.filter((m) => ['OpenAI', 'Meta', 'Mistral AI', 'Anthropic'].includes(m.creator)).length,
      frontier: allModels.filter((m) => m.categories.includes('frontier')).length,
      'open-weight': allModels.filter((m) => m.categories.includes('open-weight')).length,
      reasoning: allModels.filter((m) => m.categories.includes('reasoning')).length,
      coding: allModels.filter((m) => m.categories.includes('coding')).length,
      multimodal: allModels.filter((m) => m.categories.includes('multimodal')).length,
    };
    return counts;
  }, [allModels, userData.bookmarks]);

  // Filtering & Sorting
  const filteredModels = useMemo(() => {
    return allModels
      .filter((model) => {
        // Category filter
        if (category === 'new-drops') {
          if (!model.isNew) return false;
        } else if (category === 'saved') {
          if (!userData.bookmarks.includes(model.id)) return false;
        } else if (category === 'azure') {
          const azureCreators = ['OpenAI', 'Meta', 'Mistral AI', 'Anthropic'];
          if (!azureCreators.includes(model.creator)) return false;
        } else if (category !== 'all' && !model.categories.includes(category as any)) {
          return false;
        }

        // Creator filter
        if (selectedCreator !== 'all' && model.creator !== selectedCreator) {
          return false;
        }

        // Search query
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          return (
            model.name.toLowerCase().includes(q) ||
            model.creator.toLowerCase().includes(q) ||
            model.badge.toLowerCase().includes(q) ||
            model.headline.toLowerCase().includes(q) ||
            model.specs.architecture.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
        if (sortBy === 'sweBench') return (b.benchmarks.sweBench || 0) - (a.benchmarks.sweBench || 0);
        if (sortBy === 'elo') return (b.benchmarks.chatbotArenaElo || 0) - (a.benchmarks.chatbotArenaElo || 0);
        if (sortBy === 'oldest') return new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime();
        if (sortBy === 'price') return a.pricing.inputPer1M - b.pricing.inputPer1M;
        if (sortBy === 'context') return b.specs.contextWindowTokens - a.specs.contextWindowTokens;
        return 0;
      });
  }, [allModels, searchTerm, category, selectedCreator, sortBy, userData.bookmarks]);

  const categories: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: `All (${categoryCounts.all})` },
    { id: 'new-drops', label: `⚡ New Drops (${categoryCounts['new-drops']})` },
    { id: 'saved', label: `★ Saved (${categoryCounts.saved})` },
    { id: 'frontier', label: `Frontier (${categoryCounts.frontier})` },
    { id: 'open-weight', label: `Open Weight (${categoryCounts['open-weight']})` },
    { id: 'reasoning', label: `Reasoning (${categoryCounts.reasoning})` },
    { id: 'coding', label: `Coding (${categoryCounts.coding})` },
    { id: 'multimodal', label: `Multimodal (${categoryCounts.multimodal})` },
    { id: 'azure', label: `Azure Foundry (${categoryCounts.azure})` },
  ];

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
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <Sparkles size={22} style={{ color: 'var(--accent-blue)' }} />
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Frontier Radar
            </h1>
            <span className="telemetry-beacon">
              <span className="pulsing-dot" />
              <span>LIVE TELEMETRY</span>
            </span>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Tracking {allModels.length} foundation architectures · Sync verified {lastSyncTime || 'now'}
          </p>
        </div>

        <div className="topbar-actions">
          {comparingIds.length > 0 && onNavigateToCompare && (
            <button
              className="topbar-compare-badge"
              onClick={onNavigateToCompare}
              title="Open comparison showdown"
            >
              <GitCompare size={14} />
              <span>Showdown ({comparingIds.length}/3)</span>
            </button>
          )}

          <button
            className="action-icon-btn"
            onClick={onRunSync}
            title="Sync latest drops"
          >
            <RefreshCw size={16} className={isSyncing ? 'spin-animation' : ''} />
          </button>
          <button
            className="action-icon-btn"
            onClick={onOpenAddModal}
            title="Add custom model"
          >
            <Plus size={16} />
          </button>
          <button
            className="action-icon-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title="Toggle color theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>

      {/* Executive Telemetry KPI Strip */}
      <div className="telemetry-strip">
        <div className="telemetry-card">
          <div className="telemetry-card-label">
            <span>SOTA SWE-bench</span>
            <Award size={14} style={{ color: 'var(--accent-emerald)' }} />
          </div>
          <div className="telemetry-card-value mono tabular-nums" style={{ color: 'var(--accent-emerald)' }}>
            {telemetryKpis.topSwe.score}%
          </div>
          <div className="telemetry-card-sub">
            <span className="truncate">{telemetryKpis.topSwe.model || 'Autonomous Coding'}</span>
          </div>
        </div>

        <div className="telemetry-card">
          <div className="telemetry-card-label">
            <span>Peak Arena Elo</span>
            <Zap size={14} style={{ color: 'var(--accent-amber)' }} />
          </div>
          <div className="telemetry-card-value mono tabular-nums" style={{ color: 'var(--accent-amber)' }}>
            {telemetryKpis.topElo.score}
          </div>
          <div className="telemetry-card-sub">
            <span className="truncate">{telemetryKpis.topElo.model || 'Human Preference Leader'}</span>
          </div>
        </div>

        <div className="telemetry-card">
          <div className="telemetry-card-label">
            <span>Open Weights SOTA</span>
            <Layers size={14} style={{ color: 'var(--accent-indigo)' }} />
          </div>
          <div className="telemetry-card-value mono tabular-nums" style={{ color: 'var(--accent-indigo)' }}>
            {telemetryKpis.topOpenWeight.score}%
          </div>
          <div className="telemetry-card-sub">
            <span className="truncate">{telemetryKpis.topOpenWeight.model || 'Weights Unshackled'}</span>
          </div>
        </div>

        <div className="telemetry-card">
          <div className="telemetry-card-label">
            <span>Free Tier Endpoints</span>
            <Sparkles size={14} style={{ color: 'var(--accent-blue)' }} />
          </div>
          <div className="telemetry-card-value mono tabular-nums" style={{ color: 'var(--accent-blue)' }}>
            {telemetryKpis.freeTierCount} Active
          </div>
          <div className="telemetry-card-sub">
            <span>Zero-Cost Testing APIs</span>
          </div>
        </div>
      </div>

      {/* Radar Controls Bar */}
      <div className="radar-controls-bar">
        {/* Search */}
        <div className="radar-search-container">
          <Search size={16} className="radar-search-icon" />
          <input
            type="text"
            className="radar-search-input"
            placeholder="Search models, creators, architectures, benchmarks..."
            value={searchTerm}
            onChange={(e) => {
              setSearchTerm(e.target.value);
              setDisplayLimit(24);
            }}
          />
          {searchTerm && (
            <button
              className="radar-search-clear"
              onClick={() => setSearchTerm('')}
              aria-label="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* View Mode Toggle */}
        <div className="view-mode-toggle">
          <button
            className={`view-mode-btn ${viewMode === 'grid' ? 'active' : ''}`}
            onClick={() => setViewMode('grid')}
            title="Card dossier view"
          >
            <LayoutGrid size={15} />
            <span>Grid</span>
          </button>
          <button
            className={`view-mode-btn ${viewMode === 'table' ? 'active' : ''}`}
            onClick={() => setViewMode('table')}
            title="Dense data table view"
          >
            <TableIcon size={15} />
            <span>Table</span>
          </button>
        </div>

        {/* Sort Select */}
        <select
          className="select-control"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          aria-label="Sort models"
          style={{ minWidth: '180px' }}
        >
          <option value="latest">Launch Date (Newest)</option>
          <option value="sweBench">SWE-bench (High to Low)</option>
          <option value="elo">Arena Elo (High to Low)</option>
          <option value="price">Lowest Cost (In/Out)</option>
          <option value="context">Context Window (Largest)</option>
          <option value="oldest">Launch Date (Oldest)</option>
        </select>
      </div>

      {/* Provider Filter Chips */}
      <div className="provider-chips-row hide-scrollbar">
        <button
          className={`provider-chip ${selectedCreator === 'all' ? 'active' : ''}`}
          onClick={() => setSelectedCreator('all')}
        >
          <span>All Creators ({allModels.length})</span>
        </button>
        {creatorList.map((c) => (
          <button
            key={c.creator}
            className={`provider-chip ${selectedCreator === c.creator ? 'active' : ''}`}
            onClick={() => setSelectedCreator(c.creator === selectedCreator ? 'all' : c.creator)}
          >
            <span className="provider-dot" style={{ backgroundColor: c.color }} />
            <span>{c.creator} ({c.count})</span>
          </button>
        ))}
      </div>

      {/* Category Pills Row */}
      <div className="feed-filter-row hide-scrollbar" style={{ marginBottom: '1.25rem' }}>
        {categories.map((cat) => (
          <button
            key={cat.id}
            className={`pill-btn ${category === cat.id ? 'active' : ''}`}
            onClick={() => {
              setCategory(cat.id);
              setDisplayLimit(24);
            }}
            style={{ whiteSpace: 'nowrap' }}
          >
            {cat.label}
          </button>
        ))}
      </div>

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
                className={`model-intel-card animate-fade-in ${isComparing ? 'is-comparing' : ''}`}
                style={{ animationDelay: `${(idx % 12) * 35}ms` }}
                onClick={() => onOpenModel(model.id)}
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
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {getDaysAgo(model.releaseDate)}
                    </span>
                    {syncState(model) !== 'none' && (
                      <span className="tag-badge new" style={{ fontSize: '0.75rem', padding: '2px 7px' }}>
                        {syncState(model) === 'live' ? '⚡ Live Synced' : '◷ Cached'}
                      </span>
                    )}
                    {model.pricing.isFreeTier && (
                      <span className="tag-badge new" style={{ fontSize: '0.75rem', padding: '2px 7px' }}>
                        Free
                      </span>
                    )}
                    {model.badge && !model.id.startsWith('synced-') && (
                      <span className="tag-badge badge-pill" style={{ fontSize: '0.75rem', padding: '2px 7px' }}>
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
                        the same path to the dossier. */}
                    <h3 className="model-card-name">
                      <button type="button" className="model-card-open" onClick={() => onOpenModel(model.id)}>
                        {model.name}
                      </button>
                    </h3>
                  </div>

                  <p className="model-card-headline">{model.headline}</p>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap', marginTop: '2px' }}>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {model.specs.architecture}
                    </span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>•</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                      {model.specs.license}
                    </span>
                  </div>
                </div>

                {/* 4-Cell Telemetry Matrix */}
                <div className="model-telemetry-matrix">
                  {/* Cell 1: SWE-bench */}
                  <div className="telemetry-cell">
                    <span className="telemetry-cell-label">SWE-bench</span>
                    <span
                      className="telemetry-cell-value mono tabular-nums"
                      style={{ color: model.benchmarks.sweBench ? 'var(--accent-emerald)' : 'var(--text-secondary)' }}
                    >
                      {model.benchmarks.sweBench ? `${model.benchmarks.sweBench}%` : '—'}
                    </span>
                  </div>

                  {/* Cell 2: Arena Elo */}
                  <div className="telemetry-cell">
                    <span className="telemetry-cell-label">Arena Elo</span>
                    <span
                      className="telemetry-cell-value mono tabular-nums"
                      style={{ color: model.benchmarks.chatbotArenaElo ? 'var(--accent-amber)' : 'var(--text-muted)' }}
                    >
                      {model.benchmarks.chatbotArenaElo || '—'}
                    </span>
                  </div>

                  {/* Cell 3: Context */}
                  <div className="telemetry-cell">
                    <span className="telemetry-cell-label">Context</span>
                    <span className="telemetry-cell-value mono tabular-nums">
                      {formatContextWindow(model.specs.contextWindowTokens)}
                    </span>
                  </div>

                  {/* Cell 4: Pricing */}
                  <div className="telemetry-cell">
                    <span className="telemetry-cell-label">1M In/Out</span>
                    <span
                      className="telemetry-cell-value mono tabular-nums"
                      style={{
                        color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'inherit',
                        fontSize: '0.8rem',
                      }}
                      title={
                        model.pricing.isFreeTier
                          ? '100% Free Endpoint'
                          : `$${formatTokenPrice(model.pricing.inputPer1M)} Input / $${formatTokenPrice(model.pricing.outputPer1M)} Output per 1M tokens`
                      }
                    >
                      {model.pricing.isFreeTier
                        ? 'Free'
                        : formatPricingPair(model.pricing.inputPer1M, model.pricing.outputPer1M, '/')}
                    </span>
                  </div>
                </div>

                {/* Card Action Footer */}
                <div className="model-card-footer" onClick={(e) => e.stopPropagation()}>
                  <div className="card-action-group">
                    {onToggleCompare && (
                      <button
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
                    >
                      <Star
                        size={13}
                        style={{
                          fill: isBookmarked ? 'var(--accent-amber)' : 'none',
                        }}
                      />
                    </button>
                  </div>

                  <button
                    type="button"
                    className="card-inspect-link"
                    onClick={() => onOpenModel(model.id)}
                    aria-label={`Open the ${model.name} dossier`}
                  >
                    <span>Dossier</span>
                    <ChevronRight size={13} />
                  </button>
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
          <table className="telemetry-table">
            <thead>
              <tr>
                <th style={{ width: '40px', textAlign: 'center' }}>Showdown</th>
                <th>Model</th>
                <th>Creator</th>
                <th>SWE-bench</th>
                <th>Arena Elo</th>
                <th>Context</th>
                <th>Pricing (In / Out)</th>
                <th>Speed</th>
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
                    onClick={() => onOpenModel(model.id)}
                    style={{ cursor: 'pointer' }}
                  >
                    {/* Compare Checkbox */}
                    <td
                      style={{ textAlign: 'center' }}
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onToggleCompare) onToggleCompare(model.id);
                      }}
                    >
                      <button
                        className={`card-compare-btn ${isComparing ? 'active' : ''}`}
                        style={{ padding: '4px 7px' }}
                      >
                        {isComparing ? <Check size={12} /> : <GitCompare size={12} />}
                      </button>
                    </td>

                    {/* Model Name */}
                    <td>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                        <span style={{ fontWeight: 700, color: 'var(--text-primary)' }}>
                          {model.name}
                        </span>
                        <span style={{ fontSize: '0.75rem', color: syncState(model) === 'none' ? 'var(--text-muted)' : 'var(--accent-blue)' }}>
                          {syncState(model) === 'none' ? model.badge : syncState(model) === 'live' ? '⚡ Live Synced' : '◷ Cached'}
                        </span>
                      </div>
                    </td>

                    {/* Creator */}
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span
                          className="provider-dot"
                          style={{ backgroundColor: model.creatorLogoColor }}
                        />
                        <span style={{ color: 'var(--text-secondary)' }}>{model.creator}</span>
                      </div>
                    </td>

                    {/* SWE-bench */}
                    <td>
                      <span
                        className="mono tabular-nums"
                        style={{
                          fontWeight: 700,
                          color: model.benchmarks.sweBench ? 'var(--accent-emerald)' : 'var(--text-muted)',
                        }}
                      >
                        {model.benchmarks.sweBench ? `${model.benchmarks.sweBench}%` : '—'}
                      </span>
                    </td>

                    {/* Arena Elo */}
                    <td>
                      <span
                        className="mono tabular-nums"
                        style={{
                          fontWeight: 700,
                          color: model.benchmarks.chatbotArenaElo ? 'var(--accent-amber)' : 'var(--text-muted)',
                        }}
                      >
                        {model.benchmarks.chatbotArenaElo || '—'}
                      </span>
                    </td>

                    {/* Context */}
                    <td>
                      <span className="mono tabular-nums" style={{ color: 'var(--text-secondary)' }}>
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
                            ? '100% Free Endpoint'
                            : `$${formatTokenPrice(model.pricing.inputPer1M)} Input / $${formatTokenPrice(model.pricing.outputPer1M)} Output per 1M tokens`
                        }
                      >
                        {model.pricing.isFreeTier
                          ? 'Free Tier'
                          : formatPricingPair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}
                      </span>
                    </td>

                    {/* Speed */}
                    <td>
                      <span className="mono tabular-nums" style={{ color: 'var(--text-muted)' }}>
                        {model.benchmarks.tokensPerSecond ? `${model.benchmarks.tokensPerSecond} t/s` : '—'}
                      </span>
                    </td>

                    {/* Actions */}
                    <td style={{ textAlign: 'right' }} onClick={(e) => e.stopPropagation()}>
                      <div style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
                        <button
                          className={`card-star-btn ${isBookmarked ? 'bookmarked' : ''}`}
                          onClick={() => onToggleBookmark(model.id)}
                          title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                        >
                          <Star
                            size={12}
                            style={{
                              fill: isBookmarked ? 'var(--accent-amber)' : 'none',
                            }}
                          />
                        </button>
                        <button
                          className="action-icon-btn"
                          onClick={() => onOpenModel(model.id)}
                          title="Inspect details"
                        >
                          <ChevronRight size={14} />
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
        <div style={{ textAlign: 'center', marginTop: '1rem', paddingBottom: '2rem' }}>
          <button
            className="pill-btn"
            onClick={() => setDisplayLimit((prev) => prev + 24)}
            style={{
              padding: '0.65rem 2rem',
              background: 'var(--bg-secondary)',
              border: '1px solid var(--border-strong)',
              fontSize: '0.85rem',
              fontWeight: 600,
            }}
          >
            Load Next Batch ({filteredModels.length - displayLimit} more models)
          </button>
        </div>
      )}

      {/* Empty State */}
      {filteredModels.length === 0 && (
        <div className="empty-state" style={{ padding: '3.5rem 1.5rem', textAlign: 'center' }}>
          {category === 'saved' ? (
            <>
              <Star
                size={36}
                style={{
                  color: 'var(--accent-amber)',
                  margin: '0 auto 0.75rem',
                  fill: 'var(--accent-amber)',
                }}
              />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                No bookmarked architectures yet
              </h3>
              <p
                style={{
                  fontSize: '0.85rem',
                  color: 'var(--text-muted)',
                  maxWidth: '360px',
                  margin: '0 auto',
                  lineHeight: 1.5,
                }}
              >
                Click the star on any model card in the radar to save it for quick lookup and benchmark tracking.
              </p>
            </>
          ) : (
            <>
              <Search size={36} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
              <h3 style={{ fontSize: '1.15rem', fontWeight: 800, marginBottom: '0.35rem' }}>
                No matching models found
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>
                Try adjusting your search query, clearing creator filters, or switching category tags.
              </p>
              <button
                className="btn-secondary"
                onClick={() => {
                  setSearchTerm('');
                  setCategory('all');
                  setSelectedCreator('all');
                }}
                style={{ marginTop: '1rem' }}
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
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, marginRight: '4px' }}>
              Staged ({stagedForCompare.length}/3):
            </span>
            {stagedForCompare.map((m) => (
              <span key={m.id} className="compare-tray-chip">
                <span className="provider-dot" style={{ backgroundColor: m.creatorLogoColor }} />
                <span>{m.name}</span>
                {onToggleCompare && (
                  <span
                    className="compare-tray-chip-remove"
                    onClick={() => onToggleCompare(m.id)}
                    title="Remove"
                  >
                    <X size={12} />
                  </span>
                )}
              </span>
            ))}
          </div>

          <div className="compare-tray-actions">
            <button
              className="btn-primary"
              onClick={onNavigateToCompare}
              style={{
                fontSize: '0.78rem',
                padding: '6px 14px',
                gap: '6px',
              }}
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
