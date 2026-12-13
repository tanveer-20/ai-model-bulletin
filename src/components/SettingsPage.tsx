import { Sun, Moon, Download, Plus, Star, ChevronRight, Bookmark, Shield, LogOut, RefreshCw } from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';

interface SettingsPageProps {
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  userData: UserPersonalData;
  allModels: ModelEntry[];
  onOpenExportModal: () => void;
  onOpenAddModal: () => void;
  onToggleBookmark: (id: string) => void;
  onOpenModel: (id: string) => void;
  onSaveNote: (id: string, note: string, rating: number, tags: string[]) => void;
  isAdmin?: boolean;
  onLogout?: () => void;
  autoSyncEnabled?: boolean;
  setAutoSyncEnabled?: (enabled: boolean) => void;
  autoSyncInterval?: number;
  setAutoSyncInterval?: (mins: number) => void;
  lastSyncTime?: string;
  isSyncing?: boolean;
  onRunSync?: () => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  theme,
  setTheme,
  userData,
  allModels,
  onOpenExportModal,
  onOpenAddModal,
  onToggleBookmark,
  onOpenModel,
  isAdmin,
  onLogout,
  autoSyncEnabled = true,
  setAutoSyncEnabled,
  autoSyncInterval = 15,
  setAutoSyncInterval,
  lastSyncTime,
  isSyncing = false,
  onRunSync,
}) => {
  const bookmarkedModels = allModels.filter((m) => userData.bookmarks.includes(m.id));

  return (
    <div className="feed-page">
      <div className="feed-header">
        <div>
          <h1 className="u-text-3xl u-heavy u-ls-tighter">Settings</h1>
          <p className="u-text-sm u-muted" style={{ marginTop: '0.15rem' }}>
            Preferences, bookmarks & data
          </p>
        </div>
      </div>

      {/* Account & Role */}
      <div className="u-mb-6">
        <h3 className="u-text-xs u-muted u-uppercase u-bold u-mb-3" style={{ letterSpacing: '0.08em', paddingLeft: '0.25rem' }}>
          Account & Access
        </h3>
        <div className="u-border u-radius-lg u-p-4 u-flex u-items-center u-between" style={{ background: 'var(--bg-secondary)' }}>
          <div className="u-flex u-items-center u-gap-3">
            <div className="u-flex u-items-center u-center" style={{ width: '36px', height: '36px', borderRadius: '10px', background: isAdmin ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-primary)', color: isAdmin ? 'var(--accent-amber)' : 'var(--text-muted)' }}>
              <Shield size={18} />
            </div>
            <div>
              <div className="u-bold u-text-md u-flex u-items-center u-gap-2">
                {isAdmin ? 'Admin Mode' : 'Guest Mode'}
                {isAdmin && (
                  <span className="badge u-text-xs u-bold"  style={{ background: 'var(--accent-amber)', color: '#000', padding: '1px 6px' }}>
                    VERIFIED
                  </span>
                )}
              </div>
              <div className="u-text-xs u-muted">
                {isAdmin ? 'Full administrative access enabled' : 'Browsing in public guest mode'}
              </div>
            </div>
          </div>

          {onLogout && (
            <button
              onClick={onLogout}
              className="u-flex u-items-center u-border u-secondary u-text-sm u-semibold u-cursor-pointer" style={{ gap: '0.4rem', padding: '0.5rem 0.85rem', borderRadius: '8px', background: 'var(--bg-primary)', transition: 'all 0.2s' }}
              onMouseOver={(e) => {
                e.currentTarget.style.borderColor = 'var(--accent-rose)';
                e.currentTarget.style.color = 'var(--accent-rose)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.borderColor = 'var(--border-subtle)';
                e.currentTarget.style.color = 'var(--text-secondary)';
              }}
            >
              <LogOut size={14} />
              {isAdmin ? 'Sign Out' : 'Switch to Login'}
            </button>
          )}
        </div>
      </div>

      {/* Appearance */}
      <div className="u-mb-6">
        <h3 className="u-text-xs u-muted u-uppercase u-bold u-mb-3" style={{ letterSpacing: '0.08em', paddingLeft: '0.25rem' }}>
          Appearance
        </h3>
        <div className="settings-section">
          <div className="settings-row">
            <div className="settings-row-label">
              <span>Theme</span>
              <span>{theme === 'dark' ? 'Dark Mode' : 'Light Mode'}</span>
            </div>
            <button
              className="action-icon-btn"
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </div>

      {/* Catalogue Sync */}
      <div className="u-mb-6">
        <h3 className="u-text-xs u-muted u-uppercase u-bold u-mb-3" style={{ letterSpacing: '0.08em', paddingLeft: '0.25rem' }}>
          Catalogue Sync
        </h3>
        <div className="settings-section">
          {/* Toggle Row */}
          <div className="settings-row">
            <div className="settings-row-label">
              <span>Background sync</span>
              <span>Reads OpenRouter and Hugging Face for newly published releases</span>
            </div>
            {setAutoSyncEnabled && (
              <label className="settings-toggle-switch">
                <input
                  type="checkbox"
                  checked={autoSyncEnabled}
                  onChange={(e) => setAutoSyncEnabled(e.target.checked)}
                  aria-label="Background auto-sync"
                />
                <span className="toggle-slider" />
              </label>
            )}
          </div>

          {/* Cadence Row */}
          {autoSyncEnabled && setAutoSyncInterval && (
            <div className="settings-row">
              <div className="settings-row-label">
                <span>Sync frequency</span>
                <span>How often the catalogue re-reads its sources</span>
              </div>
              <select
                className="select-control u-text-sm"
                value={autoSyncInterval}
                onChange={(e) => setAutoSyncInterval(Number(e.target.value))}
                aria-label="Sync frequency"
                 style={{ padding: '6px 12px' }}
              >
                <option value={5}>Every 5 minutes</option>
                <option value={15}>Every 15 minutes</option>
                <option value={30}>Every 30 minutes</option>
                <option value={60}>Every hour</option>
              </select>
            </div>
          )}

          {/* Trigger Manual Sync */}
          {onRunSync && (
            <div className="settings-row">
              <div className="settings-row-label">
                <span>Manual sync</span>
                <span>
                  {lastSyncTime ? (
                    <>
                      Last read <span className="sync-time">{lastSyncTime}</span>
                    </>
                  ) : (
                    'Not read yet'
                  )}{' '}
                  · {allModels.length} releases tracked
                </span>
              </div>
              <button
                className="btn-secondary u-gap-6px"
                onClick={onRunSync}
                disabled={isSyncing}
                 style={{ fontSize: '0.78rem', padding: '6px 12px' }}
              >
                <RefreshCw size={14} className={isSyncing ? 'spin-animation' : ''} />
                <span>{isSyncing ? 'Syncing...' : 'Sync now'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Data Management */}
      <div className="u-mb-6">
        <h3 className="u-text-xs u-muted u-uppercase u-bold u-mb-3" style={{ letterSpacing: '0.08em', paddingLeft: '0.25rem' }}>
          Data
        </h3>
        <div className="settings-section">
          <button className="settings-row u-cursor-pointer u-left-text u-full"  onClick={onOpenExportModal}>
            <div className="settings-row-label">
              <span>Export / Import</span>
              <span>Backup and restore your data</span>
            </div>
            <Download size={16} className="u-muted" />
          </button>
          <button className="settings-row u-cursor-pointer u-left-text u-full"  onClick={onOpenAddModal}>
            <div className="settings-row-label">
              <span>Add a custom release</span>
              <span>Track a release the catalogue has not read</span>
            </div>
            <Plus size={16} className="u-muted" />
          </button>
        </div>
      </div>

      {/* Bookmarked Models */}
      <div>
        <h3 className="u-text-xs u-muted u-uppercase u-bold u-mb-3" style={{ letterSpacing: '0.08em', paddingLeft: '0.25rem' }}>
          <Bookmark size={12} className="u-valign-middle" style={{ marginRight: '0.35rem' }} />
          Saved Models ({bookmarkedModels.length})
        </h3>
        {bookmarkedModels.length > 0 ? (
          <div className="feed-list">
            {bookmarkedModels.map((model) => (
              <div
                key={model.id}
                className="model-tile"
                onClick={() => onOpenModel(model.id)}
              >
                <div className="model-tile-avatar u-text-s"  style={{ width: 36, height: 36 }}>
                  {model.creator.charAt(0)}
                </div>
                <div className="model-tile-content" style={{ gap: '0.1rem' }}>
                  <div className="model-tile-name-row">
                    {/* The name is the tile's real control; the tile itself
                        is a mouse convenience, so a keyboard user has the
                        same path. */}
                    <span className="model-tile-name u-text-l" >
                      <button
                        type="button"
                        className="model-tile-open"
                        onClick={() => onOpenModel(model.id)}
                      >
                        {model.name}
                      </button>
                    </span>
                  </div>
                  <span className="model-tile-creator">{model.creator} · {model.releaseDateFormatted}</span>
                </div>
                <div className="model-tile-right">
                  <button
                    className="action-icon-btn model-tile-bookmark"
                    onClick={(e) => {
                      e.stopPropagation();
                      onToggleBookmark(model.id);
                    }}
                    aria-label={`Remove ${model.name} from saved models`}
                    title="Remove bookmark"
                  >
                    <Star size={14} className="u-amber" style={{ fill: 'var(--accent-amber)' }} />
                  </button>
                  <ChevronRight size={16} className="model-tile-arrow" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state" style={{ padding: '2rem' }}>
            <Star size={24} className="u-muted" />
            <p className="u-mt-2">No saved models yet. Tap the star on any model to save it.</p>
          </div>
        )}
      </div>
    </div>
  );
};
