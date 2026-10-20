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
          <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Settings</h1>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
            Preferences, bookmarks & data
          </p>
        </div>
      </div>

      {/* Account & Role */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
          Account & Access
        </h3>
        <div style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-subtle)',
          borderRadius: 'var(--radius-lg)',
          padding: '1rem',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
            <div style={{
              width: '36px',
              height: '36px',
              borderRadius: '10px',
              background: isAdmin ? 'rgba(245, 158, 11, 0.15)' : 'var(--bg-primary)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              color: isAdmin ? 'var(--accent-amber)' : 'var(--text-muted)'
            }}>
              <Shield size={18} />
            </div>
            <div>
              <div style={{ fontWeight: 700, fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {isAdmin ? 'Admin Mode' : 'Guest Mode'}
                {isAdmin && (
                  <span className="badge" style={{ fontSize: '0.75rem', background: 'var(--accent-amber)', color: '#000', padding: '1px 6px', fontWeight: 700 }}>
                    VERIFIED
                  </span>
                )}
              </div>
              <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                {isAdmin ? 'Full administrative access enabled' : 'Browsing in public guest mode'}
              </div>
            </div>
          </div>

          {onLogout && (
            <button
              onClick={onLogout}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.4rem',
                padding: '0.5rem 0.85rem',
                borderRadius: '8px',
                background: 'var(--bg-primary)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-secondary)',
                fontSize: '0.8rem',
                fontWeight: 600,
                cursor: 'pointer',
                transition: 'all 0.2s'
              }}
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
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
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

      {/* Automated Telemetry Sync */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
          Automated Telemetry Sync
        </h3>
        <div className="settings-section">
          {/* Toggle Row */}
          <div className="settings-row">
            <div className="settings-row-label">
              <span>Background Auto-Sync</span>
              <span>Continuously polls OpenRouter & Hugging Face for newly published models</span>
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
                <span>Sync Cadence</span>
                <span>Interval between background telemetry checks</span>
              </div>
              <select
                className="select-control"
                value={autoSyncInterval}
                onChange={(e) => setAutoSyncInterval(Number(e.target.value))}
                aria-label="Sync cadence"
                style={{ padding: '6px 12px', fontSize: '0.8rem' }}
              >
                <option value={5}>Every 5 minutes (Real-time)</option>
                <option value={15}>Every 15 minutes (Standard)</option>
                <option value={30}>Every 30 minutes</option>
                <option value={60}>Every 1 hour</option>
              </select>
            </div>
          )}

          {/* Trigger Manual Sync */}
          {onRunSync && (
            <div className="settings-row">
              <div className="settings-row-label">
                <span>Manual Verification</span>
                <span>Last verified {lastSyncTime || 'Just now'} · {allModels.length} models tracked</span>
              </div>
              <button
                className="btn-secondary"
                onClick={onRunSync}
                disabled={isSyncing}
                style={{ fontSize: '0.78rem', padding: '6px 12px', gap: '6px' }}
              >
                <RefreshCw size={14} className={isSyncing ? 'spin-animation' : ''} />
                <span>{isSyncing ? 'Syncing...' : 'Sync Now'}</span>
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Data Management */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
          Data
        </h3>
        <div className="settings-section">
          <button className="settings-row" style={{ cursor: 'pointer', textAlign: 'left', width: '100%' }} onClick={onOpenExportModal}>
            <div className="settings-row-label">
              <span>Export / Import</span>
              <span>Backup and restore your data</span>
            </div>
            <Download size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
          <button className="settings-row" style={{ cursor: 'pointer', textAlign: 'left', width: '100%' }} onClick={onOpenAddModal}>
            <div className="settings-row-label">
              <span>Add Custom Model</span>
              <span>Manually track a new model drop</span>
            </div>
            <Plus size={16} style={{ color: 'var(--text-muted)' }} />
          </button>
        </div>
      </div>

      {/* Bookmarked Models */}
      <div>
        <h3 style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
          <Bookmark size={12} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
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
                <div className="model-tile-avatar" style={{ backgroundColor: model.creatorLogoColor, width: 36, height: 36, fontSize: '0.85rem' }}>
                  {model.creator.charAt(0)}
                </div>
                <div className="model-tile-content" style={{ gap: '0.1rem' }}>
                  <div className="model-tile-name-row">
                    {/* The name is the tile's real control; the tile itself
                        is a mouse convenience, so a keyboard user has the
                        same path. */}
                    <span className="model-tile-name" style={{ fontSize: '0.95rem' }}>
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
                    <Star size={14} style={{ fill: 'var(--accent-amber)', color: 'var(--accent-amber)' }} />
                  </button>
                  <ChevronRight size={16} className="model-tile-arrow" />
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="empty-state" style={{ padding: '2rem' }}>
            <Star size={24} style={{ color: 'var(--text-muted)' }} />
            <p style={{ marginTop: '0.5rem' }}>No saved models yet. Tap the star on any model to save it.</p>
          </div>
        )}
      </div>
    </div>
  );
};
