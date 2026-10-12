import { useState, useEffect } from 'react';
import { 
  X, 
  TrendingUp, 
  ShieldCheck, 
  Zap, 
  Sparkles, 
  ExternalLink, 
  Star, 
  CheckCircle2, 
  AlertTriangle, 
  Save, 
  Tag, 
  Link as LinkIcon 
} from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';
import { formatPricingPair } from '../utils/formatters';

interface ModelDossierModalProps {
  model: ModelEntry | null;
  onClose: () => void;
  userData: UserPersonalData;
  onSaveNote: (modelId: string, note: string, rating: number, customTags: string[]) => void;
  onToggleBookmark: (modelId: string) => void;
}

export const ModelDossierModal: React.FC<ModelDossierModalProps> = ({
  model,
  onClose,
  userData,
  onSaveNote,
  onToggleBookmark
}) => {
  const modelId = model?.id || '';
  const existingNoteData = (model ? userData.notes[modelId] : null) || {
    note: '',
    rating: 0,
    customTags: []
  };

  const [noteText, setNoteText] = useState(existingNoteData.note || '');
  const [rating, setRating] = useState(existingNoteData.rating || 0);
  const [tagsInput, setTagsInput] = useState((existingNoteData.customTags || []).join(', '));
  const [savedSuccess, setSavedSuccess] = useState(false);

  useEffect(() => {
    if (model) {
      const data = userData.notes[model.id] || { note: '', rating: 0, customTags: [] };
      setNoteText(data.note || '');
      setRating(data.rating || 0);
      setTagsInput((data.customTags || []).join(', '));
    }
  }, [model, userData.notes]);

  if (!model) return null;

  const isBookmarked = userData.bookmarks.includes(model.id);

  const handleSaveNotes = () => {
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter((t) => t.length > 0);
    onSaveNote(model.id, noteText, rating, parsedTags);
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div 
        className="modal-content animate-slide-up" 
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: 920 }}
      >
        {/* Header */}
        <div className="modal-header">
          <div className="creator-group">
            <div 
              className="creator-avatar" 
              style={{ backgroundColor: model.creatorLogoColor, width: 38, height: 38, fontSize: '1rem' }}
            >
              {model.creator.charAt(0)}
            </div>
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 800, letterSpacing: '-0.02em', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                {model.name}
                <span className="tag-badge badge-pill">{model.badge}</span>
              </h2>
              <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                By {model.creator} • Released {model.releaseDateFormatted} • Predecessor: {model.predecessor}
              </p>
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <button
              className="action-icon-btn"
              onClick={() => onToggleBookmark(model.id)}
              title={isBookmarked ? 'Remove bookmark' : 'Bookmark model'}
            >
              <Star 
                size={16} 
                style={{ 
                  fill: isBookmarked ? 'var(--accent-amber)' : 'none', 
                  color: isBookmarked ? 'var(--accent-amber)' : 'var(--text-muted)' 
                }} 
              />
            </button>
            <button className="action-icon-btn" onClick={onClose}>
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Modal Scrollable Body */}
        <div className="modal-body">
          {/* Executive Summary */}
          <div className="dossier-card" style={{ borderLeft: '3px solid var(--accent-blue)' }}>
            <h4>
              <Sparkles size={16} style={{ color: 'var(--accent-blue)' }} />
              <span>Executive Brief & TL;DR</span>
            </h4>
            <p style={{ fontSize: '0.9rem', color: 'var(--text-primary)', lineHeight: 1.5, fontWeight: 500 }}>
              {model.headline}
            </p>
            <ul style={{ paddingLeft: '1.2rem', fontSize: '0.85rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {model.summaryPoints.map((pt, idx) => (
                <li key={idx}>{pt}</li>
              ))}
            </ul>
          </div>

          {/* Deep Differentiators: How It Beats Predecessor & Frontier Showdown */}
          <div className="dossier-grid">
            {/* Box 1: vs Predecessor */}
            <div className="dossier-card" style={{ background: 'rgba(56, 189, 248, 0.05)', borderColor: 'rgba(56, 189, 248, 0.2)' }}>
              <h4 style={{ color: 'var(--accent-blue)' }}>
                <TrendingUp size={16} />
                <span>How It Beats {model.predecessor || 'vPrevious'}</span>
              </h4>
              <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {model.beatsPredecessor.highlight}
              </p>
              <ul style={{ paddingLeft: '1.1rem', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {model.beatsPredecessor.keyGains.map((gain, idx) => (
                  <li key={idx}>{gain}</li>
                ))}
              </ul>
              <div style={{ marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(56, 189, 248, 0.15)', fontSize: '0.75rem', fontFamily: 'var(--font-mono)', color: 'var(--accent-blue)' }}>
                Delta: {model.beatsPredecessor.benchmarkDelta}
              </div>
            </div>

            {/* Box 2: vs Frontier (Anthropic & OpenAI) */}
            <div className="dossier-card" style={{ background: 'rgba(129, 140, 248, 0.05)', borderColor: 'rgba(129, 140, 248, 0.2)' }}>
              <h4 style={{ color: 'var(--accent-indigo)' }}>
                <ShieldCheck size={16} />
                <span>Frontier Compete: vs Anthropic & OpenAI</span>
              </h4>
              <p style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                {model.competesWithFrontier.stance}
              </p>
              <div style={{ fontSize: '0.8rem', display: 'flex', flexDirection: 'column', gap: '0.45rem', color: 'var(--text-secondary)' }}>
                <div>
                  <strong style={{ color: '#D97706' }}>vs Anthropic (Claude):</strong> {model.competesWithFrontier.vsAnthropic}
                </div>
                <div>
                  <strong style={{ color: '#10A37F' }}>vs OpenAI (GPT/o-series):</strong> {model.competesWithFrontier.vsOpenAI}
                </div>
              </div>
              <div style={{ marginTop: 'auto', paddingTop: '0.5rem', borderTop: '1px solid rgba(129, 140, 248, 0.15)', fontSize: '0.75rem', color: 'var(--accent-indigo)', fontWeight: 600 }}>
                Key Edge: {model.competesWithFrontier.keyDifferentiator}
              </div>
            </div>
          </div>

          {/* Benchmarks & Technical Specs */}
          <div className="dossier-grid">
            {/* Benchmarks Visual Bars */}
            <div className="dossier-card">
              <h4>
                <Zap size={16} style={{ color: 'var(--accent-amber)' }} />
                <span>Benchmark Scorecard</span>
              </h4>
              <div className="bench-bar-group">
                {model.benchmarks.sweBench !== undefined && (
                  <div className="bench-bar-item">
                    <div className="bench-bar-header">
                      <span>SWE-bench Verified (Code)</span>
                      <strong className="mono">{model.benchmarks.sweBench}%</strong>
                    </div>
                    <div className="bench-bar-track">
                      <div className="bench-bar-fill" style={{ width: `${model.benchmarks.sweBench}%`, background: 'var(--accent-emerald)' }} />
                    </div>
                  </div>
                )}

                {model.benchmarks.math500 !== undefined && (
                  <div className="bench-bar-item">
                    <div className="bench-bar-header">
                      <span>MATH-500 (Competition Math)</span>
                      <strong className="mono">{model.benchmarks.math500}%</strong>
                    </div>
                    <div className="bench-bar-track">
                      <div className="bench-bar-fill" style={{ width: `${model.benchmarks.math500}%`, background: 'var(--accent-indigo)' }} />
                    </div>
                  </div>
                )}

                {model.benchmarks.gpqaDiamond !== undefined && (
                  <div className="bench-bar-item">
                    <div className="bench-bar-header">
                      <span>GPQA Diamond (PhD Science)</span>
                      <strong className="mono">{model.benchmarks.gpqaDiamond}%</strong>
                    </div>
                    <div className="bench-bar-track">
                      <div className="bench-bar-fill" style={{ width: `${model.benchmarks.gpqaDiamond}%`, background: 'var(--accent-blue)' }} />
                    </div>
                  </div>
                )}

                {model.benchmarks.mmluPro !== undefined && (
                  <div className="bench-bar-item">
                    <div className="bench-bar-header">
                      <span>MMLU-Pro (Reasoning Density)</span>
                      <strong className="mono">{model.benchmarks.mmluPro}%</strong>
                    </div>
                    <div className="bench-bar-track">
                      <div className="bench-bar-fill" style={{ width: `${model.benchmarks.mmluPro}%`, background: 'var(--accent-amber)' }} />
                    </div>
                  </div>
                )}

                {model.benchmarks.chatbotArenaElo && (
                  <div className="bench-bar-item">
                    <div className="bench-bar-header">
                      <span>Chatbot Arena Elo</span>
                      <strong className="mono">{model.benchmarks.chatbotArenaElo} Elo</strong>
                    </div>
                    <div className="bench-bar-track">
                      <div className="bench-bar-fill" style={{ width: `${Math.min(100, ((model.benchmarks.chatbotArenaElo - 1200) / 250) * 100)}%`, background: 'var(--accent-rose)' }} />
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Architecture & Specs */}
            <div className="dossier-card">
              <h4>
                <Tag size={16} style={{ color: 'var(--accent-blue)' }} />
                <span>Architecture & Access Specs</span>
              </h4>
              <table className="specs-table">
                <tbody>
                  <tr>
                    <td>Architecture</td>
                    <td>{model.specs.architecture}</td>
                  </tr>
                  <tr>
                    <td>Parameters</td>
                    <td>{model.specs.parameters}</td>
                  </tr>
                  <tr>
                    <td>Context Window</td>
                    <td>{model.specs.contextWindowDisplay}</td>
                  </tr>
                  <tr>
                    <td>Max Output</td>
                    <td>{model.specs.maxOutputTokens.toLocaleString()} tokens</td>
                  </tr>
                  <tr>
                    <td>Reasoning Mode</td>
                    <td>{model.specs.reasoningCapability}</td>
                  </tr>
                  <tr>
                    <td>Pricing (1M In/Out)</td>
                    <td>{formatPricingPair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}</td>
                  </tr>
                  <tr>
                    <td>Free Access</td>
                    <td style={{ color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'inherit' }}>
                      {model.pricing.freeTierDetails}
                    </td>
                  </tr>
                  <tr>
                    <td>License</td>
                    <td>{model.specs.license}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Strengths & Best For */}
          <div className="dossier-grid">
            <div className="dossier-card">
              <h4>
                <CheckCircle2 size={16} style={{ color: 'var(--accent-emerald)' }} />
                <span>Key Strengths & Best Use Cases</span>
              </h4>
              <ul style={{ paddingLeft: '1.1rem', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {model.bestFor.map((item, idx) => (
                  <li key={idx}><strong style={{ color: 'var(--text-primary)' }}>{item}</strong></li>
                ))}
              </ul>
            </div>

            <div className="dossier-card">
              <h4>
                <AlertTriangle size={16} style={{ color: 'var(--accent-amber)' }} />
                <span>Gotchas & Limitations</span>
              </h4>
              <ul style={{ paddingLeft: '1.1rem', fontSize: '0.8rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
                {model.weaknesses.map((item, idx) => (
                  <li key={idx}>{item}</li>
                ))}
              </ul>
            </div>
          </div>

          {/* Personal Evaluation & Private Notes (Saved in LocalStorage) */}
          <div className="dossier-card" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-strong)' }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <h4>
                <Star size={16} style={{ color: 'var(--accent-amber)' }} />
                <span>Personal Evaluation & Private Test Notes</span>
              </h4>
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}>
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    onClick={() => setRating(star)}
                    style={{ padding: '0.15rem' }}
                  >
                    <Star
                      size={18}
                      style={{
                        fill: star <= rating ? 'var(--accent-amber)' : 'none',
                        color: star <= rating ? 'var(--accent-amber)' : 'var(--text-muted)'
                      }}
                    />
                  </button>
                ))}
              </div>
            </div>

            <textarea
              className="notes-input-area"
              placeholder="Write your private test observations (e.g. 'Tested in VS Code with Cline. Fast response, zero syntax errors on TypeScript refactors')..."
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
            />

            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '1rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                className="search-input"
                style={{ flex: 1, minWidth: 200, padding: '0.45rem 0.75rem', fontSize: '0.8rem' }}
                placeholder="Custom tags (comma-separated, e.g. Daily Driver, Coding, Offline)"
                value={tagsInput}
                onChange={(e) => setTagsInput(e.target.value)}
              />
              <button
                className="btn-primary"
                onClick={handleSaveNotes}
                style={{ padding: '0.45rem 1rem' }}
              >
                <Save size={14} />
                <span>{savedSuccess ? 'Saved to Browser!' : 'Save Personal Note'}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Modal Footer with External Links */}
        <div className="modal-footer">
          {model.links.paper && (
            <a href={model.links.paper} target="_blank" rel="noreferrer" className="btn-secondary">
              <LinkIcon size={14} />
              <span>Technical Paper</span>
            </a>
          )}
          {model.links.huggingFace && (
            <a href={model.links.huggingFace} target="_blank" rel="noreferrer" className="btn-secondary">
              <LinkIcon size={14} />
              <span>Hugging Face</span>
            </a>
          )}
          {model.links.openRouter && (
            <a href={model.links.openRouter} target="_blank" rel="noreferrer" className="btn-secondary">
              <LinkIcon size={14} />
              <span>OpenRouter API</span>
            </a>
          )}
          {model.links.playground && (
            <a href={model.links.playground} target="_blank" rel="noreferrer" className="btn-primary">
              <ExternalLink size={14} />
              <span>Open Free Playground</span>
            </a>
          )}
          <button className="btn-secondary" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
