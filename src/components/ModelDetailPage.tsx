import { useState } from 'react';
import {
  ArrowLeft, Star, GitCompare, ExternalLink, ChevronRight,
  Zap, Shield, Brain, Code, DollarSign, Target, AlertTriangle, MessageSquare
} from 'lucide-react';
import type { ModelEntry } from '../types/model';

type DetailTab = 'overview' | 'benchmarks' | 'showdown' | 'specs';

interface ModelDetailPageProps {
  model: ModelEntry;
  allModels: ModelEntry[];
  isBookmarked: boolean;
  isComparing: boolean;
  userNote?: { note: string; rating?: number; customTags?: string[]; updatedAt: string };
  onBack: () => void;
  onToggleBookmark: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onSaveNote: (id: string, note: string, rating: number, tags: string[]) => void;
  onOpenModel: (id: string) => void;
}

export const ModelDetailPage: React.FC<ModelDetailPageProps> = ({
  model,
  allModels,
  isBookmarked,
  isComparing,
  userNote,
  onBack,
  onToggleBookmark,
  onToggleCompare,
  onSaveNote,
  onOpenModel,
}) => {
  const [activeTab, setActiveTab] = useState<DetailTab>('overview');
  const [noteText, setNoteText] = useState(userNote?.note || '');
  const [noteRating, setNoteRating] = useState(userNote?.rating || 0);

  const tabs: { id: DetailTab; label: string; icon: React.ReactNode }[] = [
    { id: 'overview', label: 'Overview', icon: <Brain size={15} /> },
    { id: 'benchmarks', label: 'Benchmarks', icon: <Target size={15} /> },
    { id: 'showdown', label: 'Showdown', icon: <Zap size={15} /> },
    { id: 'specs', label: 'Specs & Cost', icon: <DollarSign size={15} /> },
  ];

  const benchmarkItems = [
    { label: 'SWE-bench Verified', desc: 'Measures autonomous software engineering and bug fixing capability.', value: model.benchmarks.sweBench, color: 'var(--accent-emerald)' },
    { label: 'MATH-500', desc: 'Evaluates advanced mathematical reasoning and problem-solving.', value: model.benchmarks.math500, color: 'var(--accent-indigo)' },
    { label: 'GPQA Diamond', desc: 'Tests PhD-level expertise in physics, biology, and chemistry.', value: model.benchmarks.gpqaDiamond, color: 'var(--accent-blue)' },
    { label: 'MMLU-Pro', desc: 'Assesses broad knowledge across 14 diverse academic disciplines.', value: model.benchmarks.mmluPro, color: 'var(--accent-amber)' },
    { label: 'HumanEval', desc: 'Measures basic python coding and algorithm generation.', value: model.benchmarks.humanEval, color: 'var(--accent-rose)' },
  ];

  // Find related models from the same creator
  const relatedModels = allModels.filter((m) => m.creator === model.creator && m.id !== model.id);
  
  // Find successor (if this model is a prior version)
  const successor = allModels.find(m => 
    m.predecessor && (m.predecessor.includes(model.name) || (model.version && m.predecessor.includes(model.version)))
  );

  return (
    <div className="detail-page">
      {/* Back Button */}
      <button className="detail-back-btn" onClick={onBack}>
        <ArrowLeft size={18} />
        <span>Back</span>
      </button>

      {/* Hero Section */}
      <div className="detail-hero">
        <div className="detail-hero-avatar" style={{ backgroundColor: model.creatorLogoColor }}>
          {model.creator.charAt(0)}
        </div>
        <h1 className="detail-hero-title">{model.name}</h1>
        <p className="detail-hero-subtitle">
          <span style={{ color: model.creatorLogoColor, fontWeight: 700 }}>{model.creator}</span>
          <span className="detail-hero-dot">·</span>
          <span>{model.releaseDateFormatted}</span>
          <span className="detail-hero-dot">·</span>
          <span className="tag-badge badge-pill" style={{ fontSize: '0.7rem' }}>{model.badge}</span>
        </p>
        <p className="detail-hero-headline">{model.headline}</p>

        {/* Action Bar */}
        <div className="detail-hero-actions">
          <button
            className={`btn-secondary ${isBookmarked ? 'bookmarked' : ''}`}
            onClick={() => onToggleBookmark(model.id)}
          >
            <Star size={15} style={{ fill: isBookmarked ? 'var(--accent-amber)' : 'none', color: isBookmarked ? 'var(--accent-amber)' : 'inherit' }} />
            <span>{isBookmarked ? 'Saved' : 'Save'}</span>
          </button>
          <button
            className={`btn-secondary ${isComparing ? 'comparing' : ''}`}
            onClick={() => onToggleCompare(model.id)}
          >
            <GitCompare size={15} />
            <span>{isComparing ? 'In Compare' : 'Compare'}</span>
          </button>
          {model.links.playground && (
            <a
              href={model.links.playground}
              target="_blank"
              rel="noreferrer"
              className="btn-primary"
            >
              <span>Try It</span>
              <ExternalLink size={14} />
            </a>
          )}
        </div>
      </div>

      {/* Tabs */}
      <div className="detail-tabs">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            className={`detail-tab ${activeTab === tab.id ? 'active' : ''}`}
            onClick={() => setActiveTab(tab.id)}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Tab Content */}
      <div className="detail-section animate-fade-in" key={activeTab}>
        {/* === OVERVIEW === */}
        {activeTab === 'overview' && (
          <>
            {/* Summary Points */}
            <div className="detail-card">
              <h3 className="detail-card-title">
                <Brain size={16} style={{ color: 'var(--accent-blue)' }} />
                Key Breakthroughs
              </h3>
              <ul className="summary-points">
                {model.summaryPoints.map((point, i) => (
                  <li key={i}>{point}</li>
                ))}
              </ul>
            </div>

            {/* Evolution from Predecessor */}
            <div className="detail-card" style={{ borderLeft: '3px solid var(--accent-blue)' }}>
              <h3 className="detail-card-title">
                <Zap size={16} style={{ color: 'var(--accent-blue)' }} />
                Why it beats {model.predecessor}
              </h3>
              <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', lineHeight: 1.6 }}>
                {model.beatsPredecessor.highlight}
              </p>
              <ul className="summary-points" style={{ marginTop: '0.75rem' }}>
                {model.beatsPredecessor.keyGains.map((gain, i) => (
                  <li key={i}>{gain}</li>
                ))}
              </ul>
              <div className="benchmark-delta-tag mono" style={{ marginTop: '0.75rem' }}>
                {model.beatsPredecessor.benchmarkDelta}
              </div>
            </div>

            {/* Strengths / Weaknesses */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="detail-card">
                <h3 className="detail-card-title">
                  <Shield size={16} style={{ color: 'var(--accent-emerald)' }} />
                  Strengths
                </h3>
                <ul className="strength-list">
                  {model.strengths.map((s, i) => (
                    <li key={i}>{s}</li>
                  ))}
                </ul>
              </div>
              <div className="detail-card">
                <h3 className="detail-card-title">
                  <AlertTriangle size={16} style={{ color: 'var(--accent-amber)' }} />
                  Limitations
                </h3>
                <ul className="weakness-list">
                  {model.weaknesses.map((w, i) => (
                    <li key={i}>{w}</li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Best For */}
            <div className="detail-card">
              <h3 className="detail-card-title">
                <Target size={16} style={{ color: 'var(--accent-indigo)' }} />
                Ideal Use Cases
              </h3>
              <ul className="best-for-list">
                {model.bestFor.map((b, i) => (
                  <li key={i}>{b}</li>
                ))}
              </ul>
            </div>

            {/* Personal Notes */}
            <div className="detail-card">
              <h3 className="detail-card-title">
                <MessageSquare size={16} style={{ color: 'var(--text-muted)' }} />
                My Notes
              </h3>
              <textarea
                className="notes-input-area"
                placeholder="Write your personal testing notes, impressions, and observations..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginTop: '0.5rem' }}>
                <div style={{ display: 'flex', gap: '0.25rem' }}>
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      onClick={() => setNoteRating(star)}
                      style={{ padding: '0.15rem' }}
                    >
                      <Star
                        size={18}
                        style={{
                          fill: star <= noteRating ? 'var(--accent-amber)' : 'none',
                          color: star <= noteRating ? 'var(--accent-amber)' : 'var(--text-muted)',
                        }}
                      />
                    </button>
                  ))}
                </div>
                <button
                  className="btn-primary"
                  style={{ marginLeft: 'auto', fontSize: '0.8rem' }}
                  onClick={() => onSaveNote(model.id, noteText, noteRating, userNote?.customTags || [])}
                >
                  Save Note
                </button>
              </div>
            </div>
          </>
        )}

        {/* === BENCHMARKS === */}
        {activeTab === 'benchmarks' && (
          <>
            <div className="detail-card">
              <h3 className="detail-card-title">
                <Target size={16} style={{ color: 'var(--accent-emerald)' }} />
                Performance Benchmarks
              </h3>
              <div className="benchmark-section">
                {benchmarkItems.map((bench) =>
                  bench.value != null ? (
                    <div key={bench.label} className="benchmark-row" style={{ alignItems: 'flex-start' }}>
                      <div className="benchmark-label" style={{ display: 'flex', flexDirection: 'column' }}>
                        <span>{bench.label}</span>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '0.1rem', fontWeight: 400, whiteSpace: 'normal', lineHeight: 1.2 }}>{bench.desc}</span>
                      </div>
                      <div className="benchmark-bar-track" style={{ marginTop: '0.2rem' }}>
                        <div
                          className="benchmark-bar-fill"
                          style={{ width: `${bench.value}%`, background: bench.color }}
                        />
                      </div>
                      <span className="benchmark-value mono" style={{ marginTop: '0.1rem' }}>{bench.value}%</span>
                    </div>
                  ) : null
                )}
              </div>
            </div>

            {/* Arena Elo & Speed */}
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.75rem' }}>
              <div className="detail-card" style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  Chatbot Arena Elo
                </span>
                <span className="mono" style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--accent-amber)', lineHeight: 1.1, marginTop: '0.5rem', display: 'block' }}>
                  {model.benchmarks.chatbotArenaElo || '—'}
                </span>
              </div>
              <div className="detail-card" style={{ textAlign: 'center' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
                  Output Speed
                </span>
                <span className="mono" style={{ fontSize: '2.5rem', fontWeight: 800, color: 'var(--accent-blue)', lineHeight: 1.1, marginTop: '0.5rem', display: 'block' }}>
                  {model.benchmarks.tokensPerSecond || '—'}
                </span>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>tokens/sec</span>
              </div>
            </div>

            {/* vs Predecessor Side-by-Side */}
            <div className="detail-card" style={{ borderLeft: '3px solid var(--accent-emerald)', padding: '1.25rem' }}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                <h3 className="detail-card-title" style={{ margin: 0 }}>Generational Leap</h3>
                <span className="badge badge-frontier" style={{ fontSize: '0.65rem' }}>vs {model.predecessor}</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                {model.beatsPredecessor.benchmarkDelta.split('|').map((item, idx) => {
                  const parts = item.split(':');
                  if (parts.length < 2) return <div key={idx} className="mono" style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>{item.trim()}</div>;
                  
                  const label = parts[0].trim();
                  const vsParts = parts[1].split('vs');
                  
                  const currentVal = vsParts[0].trim();
                  const predVal = vsParts.length > 1 ? vsParts[1].replace(/\(.*\)/, '').trim() : '—';
                  
                  return (
                    <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', alignItems: 'center', padding: '0.5rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)' }}>
                      <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>{label}</span>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{model.predecessor}</span>
                        <span className="mono" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{predVal}</span>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', borderLeft: '1px solid var(--border-subtle)', paddingLeft: '0.5rem' }}>
                        <span style={{ fontSize: '0.65rem', color: 'var(--accent-emerald)', textTransform: 'uppercase', fontWeight: 700 }}>{model.name}</span>
                        <span className="mono" style={{ fontSize: '0.9rem', color: 'var(--accent-emerald)', fontWeight: 700 }}>{currentVal}</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* vs Successor Side-by-Side (if exists) */}
            {successor && (
              <div className="detail-card" style={{ borderLeft: '3px solid var(--accent-indigo)', padding: '1.25rem', marginTop: '1rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '1rem' }}>
                  <h3 className="detail-card-title" style={{ margin: 0 }}>Overtaken By Successor</h3>
                  <span className="badge badge-frontier" style={{ fontSize: '0.65rem', background: 'var(--accent-indigo)', color: '#fff' }}>vs {successor.name}</span>
                </div>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '1rem' }}>
                  This is a prior model. It has since been replaced by <strong>{successor.name}</strong>. Here is how they compare on benchmarks:
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {benchmarkItems.map((bench, idx) => {
                    const successorBench = successor.benchmarks[bench.label === 'SWE-bench Verified' ? 'sweBench' : bench.label === 'MATH-500' ? 'math500' : bench.label === 'GPQA Diamond' ? 'gpqaDiamond' : bench.label === 'MMLU-Pro' ? 'mmluPro' : 'humanEval' as keyof typeof successor.benchmarks];
                    if (bench.value == null || successorBench == null) return null;
                    
                    return (
                      <div key={idx} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0.5rem', alignItems: 'center', padding: '0.5rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)' }}>
                        <span style={{ fontSize: '0.75rem', fontWeight: 600, color: 'var(--text-muted)' }}>{bench.label}</span>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
                          <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase' }}>{model.name}</span>
                          <span className="mono" style={{ fontSize: '0.9rem', color: 'var(--text-secondary)' }}>{bench.value}%</span>
                        </div>
                        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', borderLeft: '1px solid var(--border-subtle)', paddingLeft: '0.5rem' }}>
                          <span style={{ fontSize: '0.65rem', color: 'var(--accent-indigo)', textTransform: 'uppercase', fontWeight: 700 }}>{successor.name}</span>
                          <span className="mono" style={{ fontSize: '0.9rem', color: 'var(--accent-indigo)', fontWeight: 700 }}>{Number(successorBench)}%</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div style={{ marginTop: '1rem' }}>
                  <button 
                    className="pill-btn" 
                    style={{ width: '100%', borderColor: 'var(--accent-indigo)', color: 'var(--accent-indigo)' }}
                    onClick={() => {
                       onToggleCompare(model.id);
                       if (model.id !== successor.id) {
                          onToggleCompare(successor.id);
                       }
                    }}
                  >
                    <GitCompare size={14} style={{ marginRight: '6px' }} />
                    Compare {model.name} vs {successor.name}
                  </button>
                </div>
              </div>
            )}
          </>
        )}

        {/* === SHOWDOWN === */}
        {activeTab === 'showdown' && (
          <>
            {/* Frontier Stance */}
            <div className="detail-card">
              <h3 className="detail-card-title">
                <Zap size={16} style={{ color: 'var(--accent-indigo)' }} />
                Frontier Position
              </h3>
              <p style={{ fontSize: '0.95rem', color: 'var(--text-primary)', lineHeight: 1.6 }}>
                {model.competesWithFrontier.stance}
              </p>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
                <strong>Key Differentiator:</strong> {model.competesWithFrontier.keyDifferentiator}
              </p>
            </div>

            {/* vs Anthropic */}
            <div className="showdown-card" style={{ paddingBottom: '12px' }}>
              <div className="showdown-header" style={{ borderColor: '#D97706' }}>
                <span style={{ color: '#D97706', fontWeight: 800 }}>⚔️ vs Anthropic Claude Fable 5</span>
              </div>
              <div className="showdown-body" style={{ paddingBottom: '8px' }}>
                <p>{model.competesWithFrontier.vsAnthropic}</p>
              </div>
              <div style={{ padding: '0 20px 12px 20px' }}>
                <button 
                  className="pill-btn" 
                  style={{ width: '100%', borderColor: '#D97706', color: '#D97706' }}
                  onClick={() => {
                     // Add both to compare
                     onToggleCompare(model.id);
                     if (model.id !== 'claude-fable-5') {
                        onToggleCompare('claude-fable-5');
                     }
                  }}
                >
                  <GitCompare size={14} style={{ marginRight: '6px' }} />
                  Compare Side-by-Side
                </button>
              </div>
            </div>

            {/* vs OpenAI */}
            <div className="showdown-card" style={{ paddingBottom: '12px' }}>
              <div className="showdown-header" style={{ borderColor: '#10A37F' }}>
                <span style={{ color: '#10A37F', fontWeight: 800 }}>⚔️ vs OpenAI GPT-5.6 Sol</span>
              </div>
              <div className="showdown-body" style={{ paddingBottom: '8px' }}>
                <p>{model.competesWithFrontier.vsOpenAI}</p>
              </div>
              <div style={{ padding: '0 20px 12px 20px' }}>
                <button 
                  className="pill-btn" 
                  style={{ width: '100%', borderColor: '#10A37F', color: '#10A37F' }}
                  onClick={() => {
                     // Add both to compare
                     onToggleCompare(model.id);
                     if (model.id !== 'gpt-5-6-sol') {
                        onToggleCompare('gpt-5-6-sol');
                     }
                  }}
                >
                  <GitCompare size={14} style={{ marginRight: '6px' }} />
                  Compare Side-by-Side
                </button>
              </div>
            </div>

            {/* Quick Comparison Links */}
            {allModels.filter((m) => m.id !== model.id && m.categories.includes('frontier')).length > 0 && (
              <div className="detail-card">
                <h3 className="detail-card-title">Compare with Other Frontier Models</h3>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                  {allModels
                    .filter((m) => m.id !== model.id && m.categories.includes('frontier'))
                    .slice(0, 4)
                    .map((m) => (
                      <button
                        key={m.id}
                        className="model-tile"
                        style={{ padding: '0.75rem' }}
                        onClick={() => {
                          onToggleCompare(model.id);
                          onToggleCompare(m.id);
                        }}
                      >
                        <div className="model-tile-avatar" style={{ backgroundColor: m.creatorLogoColor, width: 32, height: 32, fontSize: '0.75rem' }}>
                          {m.creator.charAt(0)}
                        </div>
                        <div className="model-tile-content" style={{ gap: '0.1rem' }}>
                          <span className="model-tile-name" style={{ fontSize: '0.9rem' }}>{m.name}</span>
                          <span className="model-tile-creator">{m.creator} · {m.benchmarks.sweBench}% SWE-bench</span>
                        </div>
                        <GitCompare size={16} style={{ color: 'var(--accent-blue)' }} />
                      </button>
                    ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* === SPECS & PRICING === */}
        {activeTab === 'specs' && (
          <>
            {/* Technical Specs Grid */}
            <div className="detail-card">
              <h3 className="detail-card-title">
                <Code size={16} style={{ color: 'var(--accent-blue)' }} />
                Technical Specifications
              </h3>
              <div className="specs-grid">
                <div className="spec-item">
                  <span className="spec-label">Parameters</span>
                  <span className="spec-value">{model.specs.parameters}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Architecture</span>
                  <span className="spec-value">{model.specs.architecture}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Context Window</span>
                  <span className="spec-value">{model.specs.contextWindowDisplay}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Max Output</span>
                  <span className="spec-value mono">{model.specs.maxOutputTokens.toLocaleString()} tokens</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Reasoning</span>
                  <span className="spec-value">{model.specs.reasoningCapability}</span>
                </div>
                <div className="spec-item">
                  <span className="spec-label">Modality</span>
                  <span className="spec-value">{model.specs.modality}</span>
                </div>
                <div className="spec-item" style={{ gridColumn: '1 / -1' }}>
                  <span className="spec-label">License</span>
                  <span className="spec-value">{model.specs.license}</span>
                </div>
              </div>
            </div>

            {/* Pricing Card */}
            <div className={`pricing-card ${model.pricing.isFreeTier ? 'free' : ''}`}>
              <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <h3 className="detail-card-title">
                  <DollarSign size={16} />
                  Token Pricing
                </h3>
                {model.pricing.isFreeTier && (
                  <span className="tag-badge new" style={{ fontSize: '0.75rem' }}>Free Tier Available</span>
                )}
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem', marginTop: '0.75rem' }}>
                <div style={{ textAlign: 'center', padding: '1rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Input / 1M tokens</span>
                  <span className="mono" style={{ display: 'block', fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
                    ${model.pricing.inputPer1M.toFixed(2)}
                  </span>
                </div>
                <div style={{ textAlign: 'center', padding: '1rem', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)' }}>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700 }}>Output / 1M tokens</span>
                  <span className="mono" style={{ display: 'block', fontSize: '1.75rem', fontWeight: 800, marginTop: '0.25rem' }}>
                    ${model.pricing.outputPer1M.toFixed(2)}
                  </span>
                </div>
              </div>
              {model.pricing.freeTierDetails && (
                <p style={{ fontSize: '0.8rem', color: 'var(--accent-emerald)', marginTop: '0.75rem', lineHeight: 1.5 }}>
                  💚 {model.pricing.freeTierDetails}
                </p>
              )}
            </div>

            {/* External Links */}
            <div className="detail-card">
              <h3 className="detail-card-title">Links & Resources</h3>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem' }}>
                {model.links.announcement && (
                  <a href={model.links.announcement} target="_blank" rel="noreferrer" className="link-btn">
                    Announcement <ExternalLink size={12} />
                  </a>
                )}
                {model.links.playground && (
                  <a href={model.links.playground} target="_blank" rel="noreferrer" className="link-btn">
                    Playground <ExternalLink size={12} />
                  </a>
                )}
                {model.links.apiDocs && (
                  <a href={model.links.apiDocs} target="_blank" rel="noreferrer" className="link-btn">
                    API Docs <ExternalLink size={12} />
                  </a>
                )}
                {model.links.huggingFace && (
                  <a href={model.links.huggingFace} target="_blank" rel="noreferrer" className="link-btn">
                    Hugging Face <ExternalLink size={12} />
                  </a>
                )}
                {model.links.openRouter && (
                  <a href={model.links.openRouter} target="_blank" rel="noreferrer" className="link-btn">
                    OpenRouter <ExternalLink size={12} />
                  </a>
                )}
                {model.links.paper && (
                  <a href={model.links.paper} target="_blank" rel="noreferrer" className="link-btn">
                    Research Paper <ExternalLink size={12} />
                  </a>
                )}
              </div>
            </div>
          </>
        )}
      </div>

      {/* Related Models */}
      {relatedModels.length > 0 && (
        <div className="detail-section" style={{ paddingTop: 0 }}>
          <div className="section-divider" />
          <h3 className="detail-card-title" style={{ padding: '0 0.25rem' }}>
            More from {model.creator}
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            {relatedModels.map((m) => (
              <button key={m.id} className="model-tile" style={{ padding: '0.75rem' }} onClick={() => onOpenModel(m.id)}>
                <div className="model-tile-avatar" style={{ backgroundColor: m.creatorLogoColor, width: 32, height: 32, fontSize: '0.75rem' }}>
                  {m.creator.charAt(0)}
                </div>
                <div className="model-tile-content" style={{ gap: '0.1rem' }}>
                  <span className="model-tile-name" style={{ fontSize: '0.9rem' }}>{m.name}</span>
                  <span className="model-tile-creator">{m.releaseDateFormatted}</span>
                </div>
                <ChevronRight size={16} style={{ color: 'var(--text-muted)' }} />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
