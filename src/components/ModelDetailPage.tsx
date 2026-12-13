import { useState, useRef, useEffect } from 'react';
import {
  ArrowLeft, Star, GitCompare, ExternalLink, ChevronRight,
  Zap, Shield, Brain, Code, DollarSign, Target, AlertTriangle, MessageSquare
} from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { formatPublishedPrice, formatContextWindow } from '../utils/formatters';
import { displayName } from '../domain/catalog/legacy';
import { measurementValue } from '../domain/measurements';
import { MeasurementNote, MeasurementValue } from './MeasurementValue';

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
  const [noteSaved, setNoteSaved] = useState(false);
  const saveTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (saveTimerRef.current !== null) {
        window.clearTimeout(saveTimerRef.current);
      }
    };
  }, []);

  const showReleaseSnapshot =
    model.summaryPoints.length === 0 &&
    model.strengths.length === 0 &&
    model.weaknesses.length === 0 &&
    model.bestFor.length === 0 &&
    !model.beatsPredecessor?.highlight;

  // A release that has no commentary has no Showdown tab: the tab would be
  // four empty paragraphs, and an empty tab is a slot, not information.
  const hasShowdown = Boolean(
    model.competesWithFrontier.stance ||
    model.competesWithFrontier.keyDifferentiator ||
    model.competesWithFrontier.vsAnthropic ||
    model.competesWithFrontier.vsOpenAI
  );

  const tabs: { id: DetailTab; label: string; icon: React.ReactNode }[] = ([
    { id: 'overview', label: 'Overview', icon: <Brain size={15} /> },
    { id: 'benchmarks', label: 'Benchmarks', icon: <Target size={15} /> },
    { id: 'showdown', label: 'Showdown', icon: <Zap size={15} /> },
    { id: 'specs', label: 'Specs & Cost', icon: <DollarSign size={15} /> },
  ] as { id: DetailTab; label: string; icon: React.ReactNode }[])
    .filter((tab) => tab.id !== 'showdown' || hasShowdown);

  const benchmarkItems = [
    { key: 'sweBench' as const, label: 'SWE-bench Verified', desc: 'Measures autonomous software engineering and bug fixing capability.', color: 'var(--accent-emerald)' },
    { key: 'math500' as const, label: 'MATH-500', desc: 'Evaluates advanced mathematical reasoning and problem-solving.', color: 'var(--accent-indigo)' },
    { key: 'gpqaDiamond' as const, label: 'GPQA Diamond', desc: 'Tests PhD-level expertise in physics, biology, and chemistry.', color: 'var(--accent-blue)' },
    { key: 'mmluPro' as const, label: 'MMLU-Pro', desc: 'Assesses broad knowledge across 14 diverse academic disciplines.', color: 'var(--accent-amber)' },
    { key: 'humanEval' as const, label: 'HumanEval', desc: 'Measures basic python coding and algorithm generation.', color: 'var(--accent-rose)' },
  ]
    // One colour for the bars; the metric is named on the row. A reading is
    // only drawn when it carries its own number — a value it lost is the
    // row's absence, not a bar that prints an accident.
    .map((bench) => ({
      ...bench,
      value: measurementValue(model.benchmarks[bench.key]),
      reading: model.benchmarks[bench.key],
    }));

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
        <div className="detail-hero-avatar" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-primary)' }}>
          {model.creator.charAt(0)}
        </div>
        <h1 className="detail-hero-title">{displayName(model)}</h1>
        <p className="detail-hero-subtitle">
          <span className="u-bold u-secondary">{model.creator}</span>
          {/* A separator only sits between two things: a release with no
              badge used to end on a stray "·". */}
          {model.releaseDateFormatted && (
            <>
              <span className="detail-hero-dot">·</span>
              <span>{model.releaseDateFormatted}</span>
            </>
          )}
          {model.badge && (
            <>
              <span className="detail-hero-dot">·</span>
              <span className="tag-badge badge-pill u-text-xs">{model.badge}</span>
            </>
          )}
        </p>
        {model.headline && <p className="detail-hero-headline">{model.headline}</p>}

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
              rel="noopener noreferrer"
              className="btn-secondary"
            >
              <span>Open</span>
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
            {/* Release Snapshot when synced/minimal releases lack editorial overview */}
            {showReleaseSnapshot && (
              <div className="detail-card">
                <h3 className="detail-card-title">
                  <Code size={16} className="u-muted" />
                  Release Snapshot
                </h3>
                <div className="detail-snapshot-grid">
                  <div className="spec-item">
                    <span className="spec-label">Context Window</span>
                    <span className="spec-value mono">
                      {formatContextWindow(model.specs.contextWindowTokens)}
                    </span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Pricing (In / Out)</span>
                    <span
                      className="spec-value mono"
                      title={
                        model.pricing.isFreeTier
                          ? 'Free access available'
                          : model.pricing.inputPer1M == null || model.pricing.outputPer1M == null
                            ? 'No published price for this release.'
                            : undefined
                      }
                    >
                      {model.pricing.isFreeTier
                        ? 'Free access'
                        : model.pricing.inputPer1M == null && model.pricing.outputPer1M == null
                          ? '—'
                          : `${formatPublishedPrice(model.pricing.inputPer1M)} / ${formatPublishedPrice(model.pricing.outputPer1M)}`}
                    </span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">Architecture</span>
                    <span className="spec-value">{model.specs.architecture}</span>
                  </div>
                  <div className="spec-item">
                    <span className="spec-label">License</span>
                    <span className="spec-value">{model.specs.license}</span>
                  </div>
                </div>
              </div>
            )}

            {/* Summary Points */}
            {model.summaryPoints.length > 0 && (
              <div className="detail-card">
                <h3 className="detail-card-title">
                  <Brain size={16} className="u-muted" />
                  Key Breakthroughs
                </h3>
                <ul className="summary-points">
                  {model.summaryPoints.map((point, i) => (
                    <li key={i}>{point}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Evolution from Predecessor */}
            {model.beatsPredecessor?.highlight && model.beatsPredecessor.keyGains?.length > 0 && (
              <div className="detail-card">
                <h3 className="detail-card-title">
                  <Zap size={16} className="u-muted" />
                  Why it beats {model.predecessor}
                </h3>
                <p className="u-text-md u-secondary u-lh-16">
                  {model.beatsPredecessor.highlight}
                </p>
                <ul className="summary-points u-mt-3" >
                  {model.beatsPredecessor.keyGains.map((gain, i) => (
                    <li key={i}>{gain}</li>
                  ))}
                </ul>
                {model.beatsPredecessor.benchmarkDelta && (
                  <div className="benchmark-delta-tag mono u-mt-3" >
                    {model.beatsPredecessor.benchmarkDelta}
                  </div>
                )}
              </div>
            )}

            {/* Strengths / Weaknesses */}
            {(model.strengths.length > 0 || model.weaknesses.length > 0) && (
              <div className="u-grid u-grid-2 u-gap-3">
                {model.strengths.length > 0 && (
                  <div className="detail-card">
                    <h3 className="detail-card-title">
                      <Shield size={16} className="u-emerald" />
                      Strengths
                    </h3>
                    <ul className="strength-list">
                      {model.strengths.map((s, i) => (
                        <li key={i}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {model.weaknesses.length > 0 && (
                  <div className="detail-card">
                    <h3 className="detail-card-title">
                      <AlertTriangle size={16} className="u-amber" />
                      Limitations
                    </h3>
                    <ul className="weakness-list">
                      {model.weaknesses.map((w, i) => (
                        <li key={i}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {/* Best For */}
            {model.bestFor.length > 0 && (
              <div className="detail-card">
                <h3 className="detail-card-title">
                  <Target size={16} className="u-muted" />
                  Ideal Use Cases
                </h3>
                <ul className="best-for-list">
                  {model.bestFor.map((b, i) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              </div>
            )}

            {/* Personal Notes */}
            <div className="detail-card">
              <h3 className="detail-card-title">
                <MessageSquare size={16} className="u-muted" />
                My Notes
              </h3>
              <textarea
                className="notes-input-area"
                placeholder="Write your personal testing notes, impressions, and observations..."
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
              />
              <div className="u-flex u-items-center u-gap-3 u-mt-2">
                <div className="u-flex u-gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      aria-label={`Rate ${star} out of 5 stars`}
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
                <div className="u-flex u-items-center u-gap-2" style={{ marginLeft: 'auto' }}>
                  {noteSaved && (
                    <span className="note-save-status" role="status" aria-live="polite">
                      Saved
                    </span>
                  )}
                  <button
                    type="button"
                    className="btn-primary u-text-sm"
                    onClick={() => {
                      onSaveNote(model.id, noteText, noteRating, userNote?.customTags || []);
                      setNoteSaved(true);
                      if (saveTimerRef.current !== null) {
                        window.clearTimeout(saveTimerRef.current);
                      }
                      saveTimerRef.current = window.setTimeout(() => {
                        setNoteSaved(false);
                        saveTimerRef.current = null;
                      }, 2500);
                    }}
                  >
                    Save Note
                  </button>
                </div>
              </div>
            </div>
          </>
        )}

        {/* === BENCHMARKS === */}
        {activeTab === 'benchmarks' && (
          <>
            <div className="detail-card">
              <h3 className="detail-card-title">
                <Target size={16} className="u-muted" />
                Performance Benchmarks
              </h3>
              <div className="benchmark-section">
                {benchmarkItems.map((bench) =>
                  bench.value != null ? (
                    <div key={bench.label} className="benchmark-row u-items-start" >
                      <div className="benchmark-label u-flex u-column" >
                        <span>{bench.reading?.label ?? bench.label}</span>
                        <span className="u-text-xs u-muted" style={{ marginTop: '0.1rem', fontWeight: 400, whiteSpace: 'normal', lineHeight: 1.2 }}>{bench.desc}</span>
                        <MeasurementNote measurement={bench.reading} />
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
            <div className="u-grid u-grid-2 u-gap-3">
              <div className="detail-card u-center-text" >
                <span className="u-text-xs u-muted u-uppercase u-bold" style={{ letterSpacing: '0.05em' }}>
                  Chatbot Arena Elo
                </span>
                <span className="mono u-heavy u-amber u-mt-2 u-block"  style={{ fontSize: '2.5rem', lineHeight: 1.1 }}>
                  <MeasurementValue measurement={model.benchmarks.chatbotArenaElo} />
                </span>
              </div>
              <div className="detail-card u-center-text" >
                <span className="u-text-xs u-muted u-uppercase u-bold" style={{ letterSpacing: '0.05em' }}>
                  Output Speed
                </span>
                <span className="mono u-heavy u-accent u-mt-2 u-block"  style={{ fontSize: '2.5rem', lineHeight: 1.1 }}>
                  <MeasurementValue measurement={model.benchmarks.tokensPerSecond} />
                </span>
                <span className="u-text-xs u-muted">tokens/sec</span>
              </div>
            </div>

            {/* vs Predecessor Side-by-Side */}
            {model.beatsPredecessor?.benchmarkDelta && (
              <div className="detail-card" style={{ padding: '1.25rem' }}>
                <div className="u-flex u-items-center u-between u-mb-4">
                  <h3 className="detail-card-title" style={{ margin: 0 }}>Generational Leap</h3>
                  <span className="badge badge-frontier u-text-xs" >vs {model.predecessor}</span>
                </div>
                <div className="u-flex u-column u-gap-2">
                  {model.beatsPredecessor.benchmarkDelta.split('|').map((item, idx) => {
                    const parts = item.split(':');
                    if (parts.length < 2) return <div key={idx} className="mono u-text-sm u-secondary" >{item.trim()}</div>;
                    
                    const label = parts[0].trim();
                    const vsParts = parts[1].split('vs');
                    
                    const currentVal = vsParts[0].trim();
                    const predVal = vsParts.length > 1 ? vsParts[1].replace(/\(.*\)/, '').trim() : '—';
                    
                    return (
                      <div key={idx} className="u-grid u-gap-2 u-items-center u-p-2 u-radius-md" style={{ gridTemplateColumns: '1fr 1fr 1fr', background: 'var(--bg-primary)' }}>
                        <span className="u-text-xs u-semibold u-muted">{label}</span>
                        <div className="u-flex u-column u-items-start">
                          <span className="u-text-xs u-muted u-uppercase">{model.predecessor}</span>
                          <span className="mono u-text-md u-secondary" >{predVal}</span>
                        </div>
                        <div className="u-flex u-column u-items-end" style={{ borderLeft: '1px solid var(--border-subtle)', paddingLeft: '0.5rem' }}>
                          <span className="u-text-xs u-emerald u-uppercase u-bold">{model.name}</span>
                          <span className="mono u-text-md u-emerald u-bold" >{currentVal}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* vs Successor Side-by-Side (if exists) */}
            {successor && (
              <div className="detail-card u-mt-4"  style={{ padding: '1.25rem' }}>
                <div className="u-flex u-items-center u-between u-mb-4">
                  <h3 className="detail-card-title" style={{ margin: 0 }}>Overtaken By Successor</h3>
                  <span className="badge badge-frontier u-text-xs"  >vs {successor.name}</span>
                </div>
                <p className="u-text-s u-secondary u-mb-4">
                  This is a prior model. It has since been replaced by <strong>{successor.name}</strong>. Here is how they compare on benchmarks:
                </p>
                <div className="u-flex u-column u-gap-2">
                  {benchmarkItems.map((bench, idx) => {
                    const successorBench = successor.benchmarks[bench.key];
                    if (bench.value == null || successorBench == null) return null;
                    
                    return (
                      <div key={idx} className="u-grid u-gap-2 u-items-center u-p-2 u-radius-md" style={{ gridTemplateColumns: '1fr 1fr 1fr', background: 'var(--bg-primary)' }}>
                        <span className="u-text-xs u-semibold u-muted">{bench.label}</span>
                        <div className="u-flex u-column u-items-start">
                          <span className="u-text-xs u-muted u-uppercase">{model.name}</span>
                          <span className="mono u-text-md u-secondary">
                            <MeasurementValue
                              measurement={bench.reading}
                              format={(value) => `${value}%`}
                            />
                          </span>
                        </div>
                        <div className="u-flex u-column u-items-end" style={{ borderLeft: '1px solid var(--border-subtle)', paddingLeft: '0.5rem' }}>
                          <span className="u-text-xs u-uppercase u-bold u-secondary">{successor.name}</span>
                          <span className="mono u-text-md u-bold">
                            <MeasurementValue
                              measurement={successorBench}
                              format={(value) => `${value}%`}
                            />
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="u-mt-4">
                  <button 
                    className="pill-btn u-full" 
                     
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
            {(model.competesWithFrontier.stance || model.competesWithFrontier.keyDifferentiator) && (
              <div className="detail-card">
                <h3 className="detail-card-title">
                  <Zap size={16} className="u-muted" />
                  Frontier Position
                </h3>
                {model.competesWithFrontier.stance && (
                  <p className="u-text-l u-primary u-lh-16">
                    {model.competesWithFrontier.stance}
                  </p>
                )}
                {model.competesWithFrontier.keyDifferentiator && (
                  <p className="u-text-s u-muted u-mt-2">
                    <strong>Key Differentiator:</strong> {model.competesWithFrontier.keyDifferentiator}
                  </p>
                )}
              </div>
            )}

            {[
              {
                targetId: 'claude-fable-5',
                selfTitle: 'Within Anthropic Lineup',
                vsTitle: 'vs Anthropic Claude Fable 5',
                body: model.competesWithFrontier.vsAnthropic,
              },
              {
                targetId: 'gpt-5-6-sol',
                selfTitle: 'Within OpenAI Lineup',
                vsTitle: 'vs OpenAI GPT-5.6 Sol',
                body: model.competesWithFrontier.vsOpenAI,
              },
            ]
              .filter((card) => Boolean(card.body?.trim()))
              .map((card) => (
                <div key={card.targetId} className="showdown-card" style={{ paddingBottom: '12px' }}>
                  <div className="showdown-header">
                    <span className="u-heavy" style={{ color: 'var(--accent-amber)' }}>
                      {model.id === card.targetId ? card.selfTitle : card.vsTitle}
                    </span>
                  </div>
                  <div className="showdown-body" style={{ paddingBottom: '8px' }}>
                    <p>{card.body}</p>
                  </div>
                  {model.id !== card.targetId && allModels.some((m) => m.id === card.targetId) && (
                    <div style={{ padding: '0 20px 12px 20px' }}>
                      <button
                        type="button"
                        className="pill-btn u-full"
                        onClick={() => {
                          onToggleCompare(model.id);
                          onToggleCompare(card.targetId);
                        }}
                      >
                        <GitCompare size={14} style={{ marginRight: '6px' }} />
                        Compare Side-by-Side
                      </button>
                    </div>
                  )}
                </div>
              ))}

            {/* Quick Comparison Links */}
            {allModels.filter((m) => m.id !== model.id && m.categories.includes('frontier')).length > 0 && (
              <div className="detail-card">
                <h3 className="detail-card-title">Compare with Other Frontier Models</h3>
                <div className="u-flex u-column u-gap-2">
                  {allModels
                    .filter((m) => m.id !== model.id && m.categories.includes('frontier'))
                    .slice(0, 4)
                    .map((m) => (
                      <button
                        key={m.id}
                        className="model-tile u-p-3"
                        
                        onClick={() => {
                          onToggleCompare(model.id);
                          onToggleCompare(m.id);
                        }}
                      >
                        <div className="model-tile-avatar u-text-xs"  style={{ width: 32, height: 32 }}>
                          {m.creator.charAt(0)}
                        </div>
                        <div className="model-tile-content" style={{ gap: '0.1rem' }}>
                          <span className="model-tile-name u-text-md" >{m.name}</span>
                          <span className="model-tile-creator">
                            {m.creator} ·{' '}
                            <MeasurementValue
                              measurement={m.benchmarks.sweBench}
                              format={(value) => `${value}%`}
                            />{' '}
                            SWE-bench
                          </span>
                        </div>
                        <GitCompare size={16} className="u-accent" />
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
                <Code size={16} className="u-accent" />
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
              <div className="u-flex u-items-center u-between">
                <h3 className="detail-card-title">
                  <DollarSign size={16} />
                  Token Pricing
                </h3>
                {model.pricing.isFreeTier && (
                  <span className="tag-badge new u-text-xs" >Free Tier Available</span>
                )}
              </div>
              <div className="u-grid u-grid-2 u-gap-4 u-mt-3">
                <div className="u-center-text u-p-4 u-radius-md" style={{ background: 'var(--bg-primary)' }}>
                  <span className="u-text-xs u-muted u-uppercase u-bold">Input / 1M tokens</span>
                  <span className="mono u-block u-heavy u-mt-1"  style={{ fontSize: '1.75rem' }}>
                    {formatPublishedPrice(model.pricing.inputPer1M)}
                  </span>
                </div>
                <div className="u-center-text u-p-4 u-radius-md" style={{ background: 'var(--bg-primary)' }}>
                  <span className="u-text-xs u-muted u-uppercase u-bold">Output / 1M tokens</span>
                  <span className="mono u-block u-heavy u-mt-1"  style={{ fontSize: '1.75rem' }}>
                    {formatPublishedPrice(model.pricing.outputPer1M)}
                  </span>
                </div>
              </div>
              {model.pricing.freeTierDetails && (
                <p className="u-text-sm u-emerald u-mt-3 u-lh-15">
                  💚 {model.pricing.freeTierDetails}
                </p>
              )}
            </div>

            {/* External Links */}
            <div className="detail-card">
              <h3 className="detail-card-title">Links & Resources</h3>
              <div className="u-flex u-wrap u-gap-2">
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
          <div className="u-flex u-column u-gap-2">
            {relatedModels.map((m) => (
              <button key={m.id} className="model-tile u-p-3"  onClick={() => onOpenModel(m.id)}>
                <div className="model-tile-avatar u-text-xs"  style={{ width: 32, height: 32 }}>
                  {m.creator.charAt(0)}
                </div>
                <div className="model-tile-content" style={{ gap: '0.1rem' }}>
                  <span className="model-tile-name u-text-md" >{m.name}</span>
                  <span className="model-tile-creator">{m.releaseDateFormatted}</span>
                </div>
                <ChevronRight size={16} className="u-muted" />
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
