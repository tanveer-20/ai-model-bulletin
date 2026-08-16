import { Bookmark, Star, FileText, ExternalLink } from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';

interface WatchlistNotesViewProps {
  allModels: ModelEntry[];
  userData: UserPersonalData;
  onToggleBookmark: (id: string) => void;
  onOpenDossier: (model: ModelEntry) => void;
  onSaveNote: (modelId: string, note: string, rating: number, customTags: string[]) => void;
}

export const WatchlistNotesView: React.FC<WatchlistNotesViewProps> = ({
  allModels,
  userData,
  onToggleBookmark,
  onOpenDossier,
  onSaveNote
}) => {
  // Find all models that are either bookmarked or have notes
  const savedModels = allModels.filter(
    (m) => userData.bookmarks.includes(m.id) || !!userData.notes[m.id]?.note
  );

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <h2 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Bookmark size={20} style={{ color: 'var(--accent-amber)' }} />
            <span>My Watchlist & Evaluation Notes</span>
          </h2>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Your privately tracked models, test notes, and personal ratings (saved locally in your browser).
          </p>
        </div>
      </div>

      {savedModels.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {savedModels.map((model) => {
            const noteData = userData.notes[model.id] || { note: '', rating: 0, customTags: [] };
            const isBookmarked = userData.bookmarks.includes(model.id);

            return (
              <div
                key={model.id}
                className="model-card"
                style={{ padding: '1.25rem', gap: '1rem' }}
              >
                <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '1rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                    <div
                      className="creator-avatar"
                      style={{ backgroundColor: model.creatorLogoColor, width: 34, height: 34 }}
                    >
                      {model.creator.charAt(0)}
                    </div>
                    <div>
                      <h3 style={{ fontSize: '1.05rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        {model.name}
                        <span className="tag-badge badge-pill">{model.badge}</span>
                      </h3>
                      <div style={{ fontSize: '0.725rem', color: 'var(--text-muted)' }}>
                        {model.creator} • Released {model.releaseDateFormatted}
                      </div>
                    </div>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <button
                      className="btn-secondary"
                      style={{ padding: '0.35rem 0.75rem', fontSize: '0.78rem' }}
                      onClick={() => onOpenDossier(model)}
                    >
                      <FileText size={14} />
                      <span>Full Dossier</span>
                    </button>

                    {model.links.playground && (
                      <a
                        href={model.links.playground}
                        target="_blank"
                        rel="noreferrer"
                        className="action-icon-btn"
                        title="Open Free Playground"
                      >
                        <ExternalLink size={14} />
                      </a>
                    )}

                    <button
                      className="action-icon-btn"
                      onClick={() => onToggleBookmark(model.id)}
                      title={isBookmarked ? 'Remove bookmark' : 'Bookmark'}
                    >
                      <Star
                        size={15}
                        style={{
                          fill: isBookmarked ? 'var(--accent-amber)' : 'none',
                          color: isBookmarked ? 'var(--accent-amber)' : 'var(--text-muted)'
                        }}
                      />
                    </button>
                  </div>
                </div>

                {/* Personal Note Box */}
                <div style={{ background: 'var(--bg-secondary)', padding: '1rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
                      <Star size={13} style={{ fill: 'var(--accent-amber)' }} />
                      <span>My Test Notes & Evaluation</span>
                    </span>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          onClick={() => onSaveNote(model.id, noteData.note || '', star, noteData.customTags || [])}
                        >
                          <Star
                            size={14}
                            style={{
                              fill: star <= (noteData.rating || 0) ? 'var(--accent-amber)' : 'none',
                              color: star <= (noteData.rating || 0) ? 'var(--accent-amber)' : 'var(--text-muted)'
                            }}
                          />
                        </button>
                      ))}
                    </div>
                  </div>

                  <p style={{ fontSize: '0.85rem', color: noteData.note ? 'var(--text-primary)' : 'var(--text-muted)', fontStyle: noteData.note ? 'normal' : 'italic' }}>
                    {noteData.note || 'No private notes added yet. Click "Full Dossier" to write your test observations and prompts.'}
                  </p>

                  {noteData.customTags && noteData.customTags.length > 0 && (
                    <div style={{ display: 'flex', gap: '0.35rem', flexWrap: 'wrap', marginTop: '0.25rem' }}>
                      {noteData.customTags.map((tag, idx) => (
                        <span key={idx} className="tag-badge" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', fontSize: '0.68rem' }}>
                          #{tag}
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div style={{ padding: '4rem 2rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border-strong)' }}>
          <Bookmark size={32} style={{ color: 'var(--accent-amber)', margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Your Watchlist is Empty</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 460, margin: '0.5rem auto 1.5rem auto' }}>
            Click the star icon on any model in the Bulletin or add private notes to easily track your personal evaluations.
          </p>
        </div>
      )}
    </div>
  );
};
