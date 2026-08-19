import { Sun, Moon, Download, Plus, Star, ChevronRight, Bookmark, Shield, LogOut } from 'lucide-react';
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
        <h3 style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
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
                  <span className="badge" style={{ fontSize: '0.65rem', background: 'var(--accent-amber)', color: '#000', padding: '1px 6px', fontWeight: 700 }}>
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
        <h3 style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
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
            >
              {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
            </button>
          </div>
        </div>
      </div>

      {/* Data Management */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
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
        <h3 style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.08em', marginBottom: '0.75rem', paddingLeft: '0.25rem' }}>
          <Bookmark size={12} style={{ verticalAlign: 'middle', marginRight: '0.35rem' }} />
          Saved Models ({bookmarkedModels.length})
        </h3>
        {bookmarkedModels.length > 0 ? (
          <div className="feed-list">
            {bookmarkedModels.map((model) => (
              <button
                key={model.id}
                className="model-tile"
                onClick={() => onOpenModel(model.id)}
              >
                <div className="model-tile-avatar" style={{ backgroundColor: model.creatorLogoColor, width: 36, height: 36, fontSize: '0.85rem' }}>
                  {model.creator.charAt(0)}
                </div>
                <div className="model-tile-content" style={{ gap: '0.1rem' }}>
                  <div className="model-tile-name-row">
                    <span className="model-tile-name" style={{ fontSize: '0.95rem' }}>{model.name}</span>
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
                  >
                    <Star size={14} style={{ fill: 'var(--accent-amber)', color: 'var(--accent-amber)' }} />
                  </button>
                  <ChevronRight size={16} className="model-tile-arrow" />
                </div>
              </button>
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
