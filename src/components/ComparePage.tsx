import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Plus,
  Trash2,
  ChevronRight,
  Sparkles,
  GitCompare,
  ChevronDown,
  Award,
  Zap,
  Code,
  Layers,
  X
} from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { formatTokenPrice, formatPricingPair } from '../utils/formatters';

interface ComparePageProps {
  allModels: ModelEntry[];
  comparingIds: string[];
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onOpenModel: (id: string) => void;
}

export const ComparePage: React.FC<ComparePageProps> = ({
  allModels,
  comparingIds,
  onToggleCompare,
  onClearCompare,
  onOpenModel,
}) => {
  const selectedModels = useMemo(() => {
    return allModels.filter((m) => comparingIds.includes(m.id));
  }, [allModels, comparingIds]);

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleApplyPreset = (ids: string[]) => {
    onClearCompare();
    ids.forEach((id) => onToggleCompare(id));
  };

  const benchmarkRows = [
    { key: 'sweBench' as const, label: 'SWE-bench Verified', color: 'var(--accent-emerald)', max: 100, isPercent: true },
    { key: 'chatbotArenaElo' as const, label: 'Chatbot Arena Elo', color: 'var(--accent-amber)', max: 1550, isPercent: false },
    { key: 'math500' as const, label: 'MATH-500 Reasoning', color: 'var(--accent-indigo)', max: 100, isPercent: true },
    { key: 'gpqaDiamond' as const, label: 'GPQA Diamond (PhD Level)', color: 'var(--accent-blue)', max: 100, isPercent: true },
    { key: 'mmluPro' as const, label: 'MMLU-Pro Multi-discipline', color: 'var(--accent-purple)', max: 100, isPercent: true },
    { key: 'tokensPerSecond' as const, label: 'Generation Speed (tok/s)', color: 'var(--accent-emerald)', max: 160, isPercent: false },
  ];

  // Calculate winner model ID for each benchmark
  const winners = useMemo(() => {
    const map: Record<string, string | null> = {};
    if (selectedModels.length < 2) return map;

    benchmarkRows.forEach((bench) => {
      let maxVal = -1;
      let winnerId: string | null = null;
      let countWithMax = 0;

      selectedModels.forEach((m) => {
        const val = m.benchmarks[bench.key] || 0;
        if (val > maxVal) {
          maxVal = val;
          winnerId = m.id;
          countWithMax = 1;
        } else if (val === maxVal && val > 0) {
          countWithMax++;
        }
      });

      // Only declare a leader if they strictly beat others and score > 0
      map[bench.key] = countWithMax === 1 ? winnerId : null;
    });

    return map;
  }, [selectedModels]);

  return (
    <div className="feed-page">
      {/* Header */}
      <div className="feed-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.6rem' }}>
            <GitCompare size={22} style={{ color: 'var(--accent-indigo)' }} />
            <h1 style={{ fontSize: '1.6rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Model Showdown
            </h1>
            <span className="telemetry-beacon" style={{ color: 'var(--accent-indigo-text)', background: 'var(--accent-indigo-subtle)', borderColor: 'rgba(99, 102, 241, 0.25)' }}>
              <span>{selectedModels.length}/3 ARCHITECTURES</span>
            </span>
          </div>
          <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)', marginTop: '0.2rem' }}>
            Direct architectural showdown across coding benchmarks, reasoning limits, and cost efficiency.
          </p>
        </div>

        {selectedModels.length > 0 && (
          <button
            className="btn-secondary"
            onClick={onClearCompare}
            style={{ fontSize: '0.8rem', gap: '6px' }}
          >
            <Trash2 size={14} />
            <span>Clear Showdown</span>
          </button>
        )}
      </div>

      {/* Showdown Presets */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: '1.25rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <button
            className="pill-btn"
            onClick={() => handleApplyPreset(['gpt-5-6-sol', 'claude-fable-5', 'gemini-3-7-flash'])}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Sparkles size={14} style={{ color: 'var(--accent-amber)' }} />
            <span>2026 Frontier Titans</span>
          </button>

          <button
            className="pill-btn"
            onClick={() => handleApplyPreset(['kimi-k3', 'qwen-3-8-max', 'deepseek-r2'])}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Layers size={14} style={{ color: 'var(--accent-indigo)' }} />
            <span>Open Weights Giants</span>
          </button>

          <button
            className="pill-btn"
            onClick={() => handleApplyPreset(['claude-3-7-sonnet', 'deepseek-v3', 'gpt-4-5'])}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Code size={14} style={{ color: 'var(--accent-emerald)' }} />
            <span>Autonomous Code SOTA</span>
          </button>

          <button
            className="pill-btn"
            onClick={() => handleApplyPreset(['gemini-2-0-flash', 'gpt-4o-mini', 'deepseek-v3'])}
            style={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}
          >
            <Zap size={14} style={{ color: 'var(--accent-blue)' }} />
            <span>Speed & Cost Optimizers</span>
          </button>
        </div>
      </div>

      {/* Add Model Dropdown (when < 3) */}
      {selectedModels.length < 3 && (
        <div
          ref={dropdownRef}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: '0.75rem',
            padding: '0.85rem 1.25rem',
            background: 'var(--bg-secondary)',
            borderRadius: 'var(--radius-lg)',
            border: '1px dashed var(--border-strong)',
            marginBottom: '1.5rem',
            position: 'relative',
          }}
        >
          <Plus size={16} style={{ color: 'var(--text-muted)' }} />
          <div style={{ position: 'relative', flex: 1 }}>
            <input
              type="text"
              placeholder={`Add architecture to compare (${selectedModels.length}/3 selected)...`}
              style={{
                width: '100%',
                padding: '8px 36px 8px 12px',
                background: 'var(--bg-primary)',
                borderRadius: 'var(--radius-md)',
                border: '1px solid var(--border-subtle)',
                color: 'var(--text-primary)',
                fontSize: '0.85rem',
                outline: 'none',
              }}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isDropdownOpen) setIsDropdownOpen(true);
              }}
              onClick={() => setIsDropdownOpen(true)}
            />
            <ChevronDown
              size={15}
              style={{
                color: 'var(--text-muted)',
                position: 'absolute',
                right: '12px',
                top: '50%',
                transform: 'translateY(-50%)',
                pointerEvents: 'none',
              }}
            />
          </div>

          {isDropdownOpen && (
            <div
              style={{
                position: 'absolute',
                top: 'calc(100% + 8px)',
                left: 0,
                width: '100%',
                maxHeight: '320px',
                overflowY: 'auto',
                background: 'var(--bg-card)',
                backdropFilter: 'blur(16px)',
                border: '1px solid var(--border-strong)',
                borderRadius: 'var(--radius-lg)',
                boxShadow: 'var(--shadow-modal)',
                zIndex: 100,
                display: 'flex',
                flexDirection: 'column',
                padding: '8px',
              }}
            >
              {allModels
                .filter((m) => !comparingIds.includes(m.id))
                .filter((m) =>
                  m.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  m.creator.toLowerCase().includes(searchQuery.toLowerCase()) ||
                  m.badge.toLowerCase().includes(searchQuery.toLowerCase())
                )
                .slice(0, 10)
                .map((m) => (
                  <div
                    key={m.id}
                    style={{
                      padding: '10px 12px',
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '8px',
                      transition: 'background var(--transition-fast)',
                    }}
                    onMouseEnter={(e) => (e.currentTarget.style.backgroundColor = 'var(--bg-secondary)')}
                    onMouseLeave={(e) => (e.currentTarget.style.backgroundColor = 'transparent')}
                    onClick={() => {
                      onToggleCompare(m.id);
                      setSearchQuery('');
                      setIsDropdownOpen(false);
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 700, fontSize: '0.88rem', color: 'var(--text-primary)' }}>
                        {m.name}
                      </div>
                      <div style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                        {m.creator} • {m.badge} • SWE: {m.benchmarks.sweBench ? `${m.benchmarks.sweBench}%` : '—'}
                      </div>
                    </div>
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-indigo)', fontWeight: 600 }}>
                      + Add
                    </span>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Comparison Grid */}
      {selectedModels.length > 0 ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: `repeat(${selectedModels.length}, 1fr)`,
            gap: '16px',
            alignItems: 'stretch',
            marginBottom: '32px',
          }}
          className="compare-columns"
        >
          {selectedModels.map((model) => (
            <div
              key={model.id}
              className="compare-col"
              style={{
                display: 'flex',
                flexDirection: 'column',
                gap: '16px',
                background: 'var(--bg-card)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-lg)',
                padding: '20px',
                boxShadow: 'var(--shadow-sm)',
              }}
            >
              {/* Card Header */}
              <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '8px' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
                  <div
                    className="model-tile-avatar"
                    style={{
                      backgroundColor: model.creatorLogoColor,
                      width: 40,
                      height: 40,
                      fontSize: '1rem',
                      borderRadius: 'var(--radius-md)',
                    }}
                  >
                    {model.creator.charAt(0)}
                  </div>
                  <div>
                    <h3 style={{ fontSize: '1.15rem', fontWeight: 800, letterSpacing: '-0.02em', margin: 0 }}>
                      {model.name}
                    </h3>
                    <p style={{ fontSize: '0.74rem', color: 'var(--text-muted)', margin: '2px 0 0' }}>
                      {model.creator} • {model.releaseDateFormatted}
                    </p>
                  </div>
                </div>

                <button
                  className="action-icon-btn"
                  onClick={() => onToggleCompare(model.id)}
                  title="Remove from showdown"
                  style={{ width: 28, height: 28 }}
                >
                  <X size={14} />
                </button>
              </div>

              {/* Competitive Stance */}
              <div
                style={{
                  background: 'var(--bg-secondary)',
                  border: '1px solid var(--border-subtle)',
                  borderRadius: 'var(--radius-md)',
                  padding: '10px 12px',
                  fontSize: '0.78rem',
                  color: 'var(--text-secondary)',
                  lineHeight: 1.45,
                }}
              >
                <div style={{ fontWeight: 700, color: 'var(--text-primary)', marginBottom: '3px' }}>
                  Frontier Stance
                </div>
                {model.competesWithFrontier.stance}
              </div>

              {/* Benchmarks Matrix */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Key Benchmarks
                </div>

                {benchmarkRows.map((bench) => {
                  const val = model.benchmarks[bench.key];
                  const isLeader = winners[bench.key] === model.id;
                  const percentWidth = val ? Math.min(100, (val / bench.max) * 100) : 0;

                  return (
                    <div
                      key={bench.key}
                      style={{
                        display: 'flex',
                        flexDirection: 'column',
                        gap: '4px',
                        background: isLeader ? 'rgba(16, 185, 129, 0.05)' : 'transparent',
                        padding: '6px 8px',
                        borderRadius: 'var(--radius-sm)',
                        border: isLeader ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid transparent',
                      }}
                    >
                      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                        <span style={{ fontSize: '0.72rem', color: 'var(--text-secondary)' }}>
                          {bench.label}
                        </span>

                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          {isLeader && (
                            <span className="leader-badge">
                              <Award size={10} />
                              <span>Leader</span>
                            </span>
                          )}
                          <span
                            className="mono tabular-nums"
                            style={{
                              fontSize: '0.85rem',
                              fontWeight: 800,
                              color: isLeader ? 'var(--accent-emerald)' : 'var(--text-primary)',
                            }}
                          >
                            {val ? (bench.isPercent ? `${val}%` : val) : '—'}
                          </span>
                        </div>
                      </div>

                      {/* Visual Bar */}
                      <div
                        style={{
                          height: '4px',
                          background: 'rgba(255, 255, 255, 0.06)',
                          borderRadius: '2px',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            width: `${percentWidth}%`,
                            background: isLeader ? 'var(--accent-emerald)' : bench.color,
                            borderRadius: '2px',
                            transition: 'width 0.4s ease-out',
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Technical Specifications */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', fontSize: '0.8rem', borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                <div style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '2px' }}>
                  Technical Architecture
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Context Window</span>
                  <span className="mono tabular-nums" style={{ fontWeight: 600 }}>
                    {model.specs.contextWindowDisplay}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Architecture</span>
                  <span style={{ fontWeight: 600 }}>{model.specs.architecture}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Reasoning Mode</span>
                  <span style={{ fontWeight: 600 }}>{model.specs.reasoningCapability}</span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Pricing (In / Out)</span>
                  <span
                    className="mono tabular-nums"
                    style={{
                      fontWeight: 700,
                      color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'var(--text-primary)',
                    }}
                    title={
                      model.pricing.isFreeTier
                        ? '100% Free Endpoint'
                        : `$${formatTokenPrice(model.pricing.inputPer1M)} Input / $${formatTokenPrice(model.pricing.outputPer1M)} Output per 1M tokens`
                    }
                  >
                    {model.pricing.isFreeTier
                      ? 'Free Endpoint Available'
                      : formatPricingPair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}
                  </span>
                </div>

                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>License</span>
                  <span style={{ fontWeight: 600 }}>{model.specs.license}</span>
                </div>
              </div>

              {/* Strengths */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Core Strengths
                </span>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
                  {model.strengths.slice(0, 3).map((st, i) => (
                    <span
                      key={i}
                      style={{
                        fontSize: '0.72rem',
                        padding: '2px 8px',
                        background: 'var(--bg-secondary)',
                        border: '1px solid var(--border-subtle)',
                        borderRadius: 'var(--radius-xs)',
                        color: 'var(--text-secondary)',
                      }}
                    >
                      {st}
                    </span>
                  ))}
                </div>
              </div>

              {/* View Full Dossier */}
              <button
                className="btn-primary"
                style={{ width: '100%', justifyContent: 'center', marginTop: 'auto', gap: '6px' }}
                onClick={() => onOpenModel(model.id)}
              >
                <span>Full Architectural Dossier</span>
                <ChevronRight size={14} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state" style={{ padding: '4rem 1.5rem', textAlign: 'center' }}>
          <Sparkles size={40} style={{ color: 'var(--accent-indigo)', margin: '0 auto 1rem' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 800, marginBottom: '0.4rem' }}>
            No Architectures Staged for Showdown
          </h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: '380px', margin: '0 auto 1.5rem' }}>
            Select models from the Frontier Radar using "+ Compare", or click one of the quick showdown presets below to see a side-by-side benchmark breakdown.
          </p>
          <button
            className="btn-primary"
            onClick={() => handleApplyPreset(['gpt-5-6-sol', 'claude-fable-5', 'gemini-3-7-flash'])}
            style={{ margin: '0 auto' }}
          >
            Load 2026 Frontier Titans Showdown
          </button>
        </div>
      )}
    </div>
  );
};
