import { Search, X, LayoutGrid, List, TableProperties } from 'lucide-react';
import type { LayoutMode } from '../types/model';

export type CategoryFilter = 'all' | 'reasoning' | 'open-weight' | 'coding' | 'ultra-fast' | 'multimodal' | 'free-tier';
export type SortOption = 'latest' | 'elo' | 'sweBench' | 'math' | 'price' | 'context';

interface FilterToolbarProps {
  searchTerm: string;
  setSearchTerm: (term: string) => void;
  selectedCategory: CategoryFilter;
  setSelectedCategory: (cat: CategoryFilter) => void;
  sortBy: SortOption;
  setSortBy: (sort: SortOption) => void;
  layoutMode: LayoutMode;
  setLayoutMode: (mode: LayoutMode) => void;
  totalFiltered: number;
}

const CATEGORIES: { id: CategoryFilter; label: string; icon: string }[] = [
  { id: 'all', label: 'All Releases', icon: '🌐' },
  { id: 'reasoning', label: 'Hybrid & Reasoning', icon: '🧠' },
  { id: 'free-tier', label: '100% Free / Local', icon: '🎁' },
  { id: 'open-weight', label: 'Open Weights', icon: '🔓' },
  { id: 'coding', label: 'Code & SWE-bench', icon: '💻' },
  { id: 'ultra-fast', label: 'Ultra-Fast / Flash', icon: '⚡' },
  { id: 'multimodal', label: 'Multimodal / Video', icon: '👁️' }
];

export const FilterToolbar: React.FC<FilterToolbarProps> = ({
  searchTerm,
  setSearchTerm,
  selectedCategory,
  setSelectedCategory,
  sortBy,
  setSortBy,
  layoutMode,
  setLayoutMode,
  totalFiltered
}) => {
  return (
    <div className="toolbar-section">
      <div className="toolbar-row">
        {/* Search */}
        <div className="search-box-wrapper">
          <Search size={16} className="search-icon" />
          <input
            type="text"
            className="search-input"
            placeholder="Search model name, creator, architecture, or benchmark (e.g. 'Gemini 3.7', 'SWE-bench', 'MoE')..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
          {searchTerm && (
            <button
              className="search-clear-btn"
              onClick={() => setSearchTerm('')}
              title="Clear search"
            >
              <X size={14} />
            </button>
          )}
        </div>

        {/* Sort & Layout Controls */}
        <div className="toolbar-controls">
          <select
            className="select-control"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortOption)}
            aria-label="Sort models by"
          >
            <option value="latest">Sort: Latest Drops First</option>
            <option value="elo">Sort: Chatbot Arena Elo</option>
            <option value="sweBench">Sort: SWE-bench Coding Score</option>
            <option value="math">Sort: MATH-500 Score</option>
            <option value="price">Sort: Price (Lowest / Free First)</option>
            <option value="context">Sort: Context Window Size</option>
          </select>

          <div className="view-mode-toggle">
            <button
              className={`view-mode-btn ${layoutMode === 'cards' ? 'active' : ''}`}
              onClick={() => setLayoutMode('cards')}
              title="Grid Cards View"
            >
              <LayoutGrid size={15} />
            </button>
            <button
              className={`view-mode-btn ${layoutMode === 'bulletin-stream' ? 'active' : ''}`}
              onClick={() => setLayoutMode('bulletin-stream')}
              title="Detailed Bulletin Stream"
            >
              <List size={15} />
            </button>
            <button
              className={`view-mode-btn ${layoutMode === 'compact-table' ? 'active' : ''}`}
              onClick={() => setLayoutMode('compact-table')}
              title="Compact Spec Table"
            >
              <TableProperties size={15} />
            </button>
          </div>
        </div>
      </div>

      {/* Category Pills */}
      <div className="category-pills">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.id}
            className={`pill-btn ${selectedCategory === cat.id ? 'active' : ''}`}
            onClick={() => setSelectedCategory(cat.id)}
          >
            <span>{cat.icon}</span>
            <span>{cat.label}</span>
          </button>
        ))}
        <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          Showing <strong style={{ color: 'var(--text-primary)' }}>{totalFiltered}</strong> models
        </span>
      </div>
    </div>
  );
};
