import { 
  Radio, 
  Layers, 
  Rss, 
  Calculator, 
  Bookmark, 
  Plus, 
  Download, 
  Sun, 
  Moon, 
  Sparkles 
} from 'lucide-react';
import type { ViewTab } from '../types/model';

interface HeaderProps {
  activeTab: ViewTab;
  setActiveTab: (tab: ViewTab) => void;
  theme: 'dark' | 'light';
  setTheme: (theme: 'dark' | 'light') => void;
  bookmarksCount: number;
  comparisonCount: number;
  onOpenAddModal: () => void;
  onOpenExportModal: () => void;
}

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  setActiveTab,
  theme,
  setTheme,
  bookmarksCount,
  comparisonCount,
  onOpenAddModal,
  onOpenExportModal
}) => {
  return (
    <header className="app-header">
      <div className="header-inner">
        {/* Brand */}
        <div className="brand-section">
          <div className="brand-logo-icon">
            <Radio size={20} />
          </div>
          <div className="brand-title-group">
            <h1>
              FrontierRadar
              <span className="brand-badge">
                <span className="pulsing-dot" style={{ width: 6, height: 6 }} />
                Daily Wire
              </span>
            </h1>
            <p className="brand-subtitle">Personal AI Model Intelligence & Frontier Showdown</p>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav className="main-nav">
          <button
            className={`nav-tab-btn ${activeTab === 'bulletin' ? 'active' : ''}`}
            onClick={() => setActiveTab('bulletin')}
          >
            <Sparkles size={15} />
            <span>Bulletin</span>
          </button>

          <button
            className={`nav-tab-btn ${activeTab === 'arena' ? 'active' : ''}`}
            onClick={() => setActiveTab('arena')}
          >
            <Layers size={15} />
            <span>Frontier Arena</span>
            {comparisonCount > 0 && (
              <span className="tab-badge">{comparisonCount}</span>
            )}
          </button>

          <button
            className={`nav-tab-btn ${activeTab === 'live-wire' ? 'active' : ''}`}
            onClick={() => setActiveTab('live-wire')}
          >
            <Rss size={15} />
            <span>Live Feed</span>
          </button>

          <button
            className={`nav-tab-btn ${activeTab === 'calculator' ? 'active' : ''}`}
            onClick={() => setActiveTab('calculator')}
          >
            <Calculator size={15} />
            <span>Cost Calculator</span>
          </button>

          <button
            className={`nav-tab-btn ${activeTab === 'watchlist' ? 'active' : ''}`}
            onClick={() => setActiveTab('watchlist')}
          >
            <Bookmark size={15} />
            <span>My Notes</span>
            {bookmarksCount > 0 && (
              <span className="tab-badge">{bookmarksCount}</span>
            )}
          </button>
        </nav>

        {/* Header Actions */}
        <div className="header-actions">
          <button
            className="btn-primary"
            onClick={onOpenAddModal}
            title="Add a newly released model"
          >
            <Plus size={15} />
            <span>New Drop</span>
          </button>

          <button
            className="action-icon-btn"
            onClick={onOpenExportModal}
            title="Backup & Export/Import Data"
          >
            <Download size={16} />
          </button>

          <button
            className="action-icon-btn"
            onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
            title={`Switch to ${theme === 'dark' ? 'Light' : 'Dark'} mode`}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </div>
    </header>
  );
};
