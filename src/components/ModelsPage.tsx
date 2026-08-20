import { useState, useMemo } from 'react';
import { Search, X, RefreshCw, Sun, Moon, Plus, ChevronRight, Sparkles, Star } from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';

type CategoryFilter = 'all' | 'saved' | 'frontier' | 'open-weight' | 'reasoning' | 'coding' | 'multimodal' | 'ultra-fast' | 'azure';
type SortOption = 'latest' | 'oldest' | 'elo' | 'sweBench' | 'price';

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
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [sortBy, setSortBy] = useState<SortOption>('latest');
  const [displayLimit, setDisplayLimit] = useState(15);

  const filteredModels = useMemo(() => {
    return allModels
      .filter((model) => {
        if (category === 'saved') {
          if (!userData.bookmarks.includes(model.id)) return false;
        } else if (category === 'azure') {
          const azureCreators = ['OpenAI', 'Meta', 'Mistral AI', 'Anthropic'];
          if (!azureCreators.includes(model.creator)) return false;
        } else if (category !== 'all' && !model.categories.includes(category as any)) {
          return false;
        }
        
        if (searchTerm.trim()) {
          const q = searchTerm.toLowerCase();
          return (
            model.name.toLowerCase().includes(q) ||
            model.creator.toLowerCase().includes(q) ||
            model.badge.toLowerCase().includes(q) ||
            model.headline.toLowerCase().includes(q)
          );
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'latest') return new Date(b.releaseDate).getTime() - new Date(a.releaseDate).getTime();
        if (sortBy === 'oldest') return new Date(a.releaseDate).getTime() - new Date(b.releaseDate).getTime();
        if (sortBy === 'elo') return (b.benchmarks.chatbotArenaElo || 0) - (a.benchmarks.chatbotArenaElo || 0);
        if (sortBy === 'sweBench') return (b.benchmarks.sweBench || 0) - (a.benchmarks.sweBench || 0);
        if (sortBy === 'price') return a.pricing.inputPer1M - b.pricing.inputPer1M;
        return 0;
      });
  }, [allModels, searchTerm, category, sortBy, userData.bookmarks]);

  const categories: { id: CategoryFilter; label: string }[] = [
    { id: 'all', label: 'All Models' },
    { id: 'saved', label: `★ Saved (${userData.bookmarks.length})` },
    { id: 'azure', label: 'Azure AI Foundry' },
    { id: 'frontier', label: 'Frontier' },
    { id: 'open-weight', label: 'Open Weight' },
    { id: 'reasoning', label: 'Reasoning' },
    { id: 'coding', label: 'Coding' },
    { id: 'multimodal', label: 'Multimodal' },
  ];

  const getDaysAgo = (dateStr: string) => {
    const diff = Math.floor((Date.now() - new Date(dateStr).getTime()) / (1000 * 60 * 60 * 24));
    if (diff === 0) return 'Today';
    if (diff === 1) return 'Yesterday';
    return `${diff}d ago`;
  };

  return (
    <div className="feed-page">
      {/* Header */}
      <div className="feed-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} style={{ color: 'var(--accent-blue)' }} />
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              AI Radar
            </h1>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
            {allModels.length} models tracked · Last sync {lastSyncTime || 'pending'}
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            className="action-icon-btn"
            onClick={onRunSync}
            title="Sync latest drops"
            style={{ position: 'relative' }}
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
            title="Toggle theme"
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>

      {/* Search */}
      <div className="feed-search">
        <Search size={16} className="feed-search-icon" />
        <input
          type="text"
          className="search-input"
          placeholder="Search models, creators, capabilities..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setDisplayLimit(15);
          }}
        />
        {searchTerm && (
          <button className="feed-search-clear" onClick={() => setSearchTerm('')}>
            <X size={14} />
          </button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="feed-filter-row" style={{ display: 'flex', flexWrap: 'wrap', gap: '1rem', alignItems: 'center', marginBottom: '1.5rem', marginTop: '1rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.25rem', flex: '1 1 auto' }} className="hide-scrollbar">
          {categories.map((cat) => (
            <button
              key={cat.id}
              className={`pill-btn ${category === cat.id ? 'active' : ''}`}
              onClick={() => {
                setCategory(cat.id);
                setDisplayLimit(15);
              }}
              style={{ whiteSpace: 'nowrap' }}
            >
              {cat.label}
            </button>
          ))}
        </div>
        <select
          className="select-control"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value as SortOption)}
          aria-label="Sort models"
        >
          <option value="oldest">Launch Date (Oldest)</option>
          <option value="latest">Launch Date (Newest)</option>
          <option value="elo">Arena Elo</option>
          <option value="sweBench">SWE-bench</option>
          <option value="price">Lowest Cost</option>
        </select>
      </div>

      {/* Model List */}
      <div className="feed-list">
        {filteredModels.slice(0, displayLimit).map((model, idx) => (
          <div
            key={model.id}
            className="model-tile animate-fade-in"
            style={{ animationDelay: `${(idx % 15) * 40}ms` }}
            onClick={() => onOpenModel(model.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => e.key === 'Enter' && onOpenModel(model.id)}
          >
            <div className="model-tile-avatar" style={{ backgroundColor: model.creatorLogoColor }}>
              {model.creator.charAt(0)}
            </div>

            <div className="model-tile-content">
              <div className="model-tile-name-row">
                <span className="model-tile-name">{model.name}</span>
                {model.pricing.isFreeTier && <span className="tag-badge new">Free</span>}
                {model.isNew && <span className="tag-badge badge-pill">{model.badge}</span>}
              </div>
              <span className="model-tile-creator">{model.creator}</span>
              <p className="model-tile-headline">{model.headline}</p>
            </div>

            <div className="model-tile-right">
              <div className="model-tile-meta">
                <span className="model-tile-date">{getDaysAgo(model.releaseDate)}</span>
                {model.benchmarks.sweBench && (
                  <span className="model-tile-bench mono">{model.benchmarks.sweBench}%</span>
                )}
              </div>
              <div className="model-tile-actions">
                <span
                  className="action-icon-btn model-tile-bookmark"
                  role="button"
                  tabIndex={0}
                  onClick={(e) => {
                    e.stopPropagation();
                    onToggleBookmark(model.id);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.stopPropagation();
                      onToggleBookmark(model.id);
                    }
                  }}
                  title={userData.bookmarks.includes(model.id) ? 'Remove bookmark' : 'Bookmark'}
                >
                  <Star
                    size={14}
                    style={{
                      fill: userData.bookmarks.includes(model.id) ? 'var(--accent-amber)' : 'none',
                      color: userData.bookmarks.includes(model.id) ? 'var(--accent-amber)' : 'var(--text-muted)',
                    }}
                  />
                </span>
                <ChevronRight size={16} className="model-tile-arrow" />
              </div>
            </div>
          </div>
        ))}

        {displayLimit < filteredModels.length && (
          <div style={{ textAlign: 'center', marginTop: '1rem', paddingBottom: '1rem' }}>
            <button 
              className="pill-btn" 
              onClick={() => setDisplayLimit(prev => prev + 15)}
              style={{ padding: '0.5rem 1.5rem', background: 'var(--bg-primary)' }}
            >
              Load More Models ({filteredModels.length - displayLimit} remaining)
            </button>
          </div>
        )}

        {filteredModels.length === 0 && (
          <div className="empty-state" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
            {category === 'saved' ? (
              <>
                <Star size={32} style={{ color: 'var(--accent-amber)', margin: '0 auto 0.75rem', fill: 'var(--accent-amber)' }} />
                <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.35rem' }}>No bookmarked models</h3>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '320px', margin: '0 auto' }}>
                  Tap the star icon on any model card to save it to your bookmarks for quick reference.
                </p>
              </>
            ) : (
              <>
                <Search size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
                <p>No models match your search or filter criteria.</p>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
