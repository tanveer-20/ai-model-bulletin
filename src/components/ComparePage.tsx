import React, { useState, useRef, useEffect } from 'react';
import {
  Plus, Trash2, ChevronRight, Sparkles, Layers, ChevronDown
} from 'lucide-react';
import type { ModelEntry } from '../types/model';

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
  const selectedModels = allModels.filter((m) => comparingIds.includes(m.id));

  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleApplyPreset = (ids: string[]) => {
    onClearCompare();
    ids.forEach((id) => onToggleCompare(id));
  };

  const benchmarkLabels = [
    { key: 'sweBench' as const, label: 'SWE-bench', color: 'var(--accent-emerald)' },
    { key: 'math500' as const, label: 'MATH-500', color: 'var(--accent-indigo)' },
    { key: 'gpqaDiamond' as const, label: 'GPQA', color: 'var(--accent-blue)' },
    { key: 'chatbotArenaElo' as const, label: 'Arena Elo', color: 'var(--accent-amber)' },
  ];

  return (
    <div className="feed-page">
      <div className="feed-header">
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Layers size={20} style={{ color: 'var(--accent-indigo)' }} />
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Compare</h1>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
            Side-by-side model showdown ({selectedModels.length}/3)
          </p>
        </div>
        {selectedModels.length > 0 && (
          <button className="btn-secondary" onClick={onClearCompare} style={{ fontSize: '0.8rem' }}>
            <Trash2 size={14} />
            <span>Clear</span>
          </button>
        )}
      </div>

      {/* Presets */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem', marginBottom: selectedModels.length < 3 ? '0' : '1.5rem' }}>
        <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', textTransform: 'uppercase', fontWeight: 700, letterSpacing: '0.05em' }}>
          Quick Showdowns
        </span>
        <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
          <button className="pill-btn" onClick={() => handleApplyPreset(['gpt-5-6-sol', 'claude-fable-5', 'gemini-3-7-flash'])}>
            👑 2026 Flagships
          </button>
          <button className="pill-btn" onClick={() => handleApplyPreset(['kimi-k3', 'qwen-3-8-max', 'deepseek-r2'])}>
            🔓 Open Weights Titans
          </button>
          {selectedModels.length === 1 && selectedModels[0].id !== 'claude-fable-5' && (
            <button className="pill-btn" style={{ borderColor: 'var(--accent-amber)', color: 'var(--accent-amber)' }} onClick={() => handleApplyPreset([selectedModels[0].id, 'claude-fable-5'])}>
              ⚔️ Vs Claude Fable 5
            </button>
          )}
          {selectedModels.length === 1 && selectedModels[0].id !== 'gpt-5-6-sol' && (
            <button className="pill-btn" style={{ borderColor: 'var(--accent-emerald)', color: 'var(--accent-emerald)' }} onClick={() => handleApplyPreset([selectedModels[0].id, 'gpt-5-6-sol'])}>
              ⚔️ Vs GPT-5.6 Sol
            </button>
          )}
        </div>
      </div>

      {/* Add selector if < 3 */}
      {selectedModels.length < 3 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-strong)', margin: '1.5rem 0', position: 'relative' }} ref={dropdownRef}>
          <Plus size={16} style={{ color: 'var(--text-muted)' }} />
          <div style={{ position: 'relative', flex: 1 }}>
            <input 
              type="text"
              className="select-control" 
              placeholder="Search or add model to compare..."
              style={{ width: '100%', padding: '10px 36px 10px 12px', background: 'var(--bg-primary)', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', cursor: 'text', color: 'var(--text-primary)', outline: 'none' }}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isDropdownOpen) setIsDropdownOpen(true);
              }}
              onClick={() => setIsDropdownOpen(true)}
            />
            <ChevronDown size={16} style={{ color: 'var(--text-muted)', position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }} />
          </div>
          
          {isDropdownOpen && (
            <div style={{ 
              position: 'absolute', 
              top: 'calc(100% + 8px)', 
              left: 0, 
              width: '100%', 
              maxHeight: '300px', 
              overflowY: 'auto', 
              background: 'var(--bg-primary)', 
              border: '1px solid var(--border-strong)', 
              borderRadius: 'var(--radius-lg)', 
              boxShadow: 'var(--shadow-lg)', 
              zIndex: 100,
              display: 'flex',
              flexDirection: 'column',
              padding: '8px'
            }}>
              {allModels
                .filter((m) => !comparingIds.includes(m.id))
                .filter((m) => m.name.toLowerCase().includes(searchQuery.toLowerCase()) || m.creator.toLowerCase().includes(searchQuery.toLowerCase()))
                .map((m) => (
                  <div 
                    key={m.id} 
                    style={{ 
                      padding: '10px 12px', 
                      borderRadius: 'var(--radius-md)',
                      cursor: 'pointer',
                      display: 'flex',
                      flexDirection: 'column',
                      gap: '4px',
                      transition: 'background var(--transition-fast)'
                    }}
                    onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'var(--bg-secondary)'}
                    onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                    onClick={() => {
                      onToggleCompare(m.id);
                      setSearchQuery('');
                      setIsDropdownOpen(false);
                    }}
                  >
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{m.name}</div>
                    <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{m.creator} • {m.releaseDateFormatted}</div>
                  </div>
                ))}
            </div>
          )}
        </div>
      )}

      {/* Comparison Cards */}
      {selectedModels.length > 0 ? (
        <div style={{ display: 'flex', flexDirection: 'row', gap: '16px', alignItems: 'stretch', overflowX: 'auto', paddingBottom: '8px' }}>
          {selectedModels.map((model) => (
            <div key={model.id} className="compare-col" style={{ flex: '1 1 0', minWidth: '240px', margin: 0 }}>
              {/* Header */}
              <div className="compare-col-header">
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div className="model-tile-avatar" style={{ backgroundColor: model.creatorLogoColor, width: 36, height: 36, fontSize: '0.85rem', flexShrink: 0 }}>
                    {model.creator.charAt(0)}
                  </div>
                  <div style={{ flex: 1, minWidth: 0, paddingRight: '4px' }}>
                    <h3 style={{ fontSize: '1rem', fontWeight: 800, lineHeight: 1.2, wordBreak: 'break-word' }}>{model.name}</h3>
                    <p style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{model.creator} · {model.releaseDateFormatted}</p>
                  </div>
                  <button className="action-icon-btn" style={{ width: 24, height: 24, flexShrink: 0 }} onClick={() => onToggleCompare(model.id)} title="Remove">&times;</button>
                </div>
              </div>

              {/* Benchmarks */}
              {benchmarkLabels.map((bench) => {
                const val = model.benchmarks[bench.key];
                const isElo = bench.key === 'chatbotArenaElo';
                return (
                  <div key={bench.key} className="benchmark-row" style={{ gap: '0.35rem' }}>
                    <span className="benchmark-label" style={{ fontSize: '0.7rem' }}>{bench.label}</span>
                    {!isElo ? (
                      <>
                        <div className="benchmark-bar-track">
                          <div className="benchmark-bar-fill" style={{ width: `${val || 0}%`, background: bench.color }} />
                        </div>
                        <span className="benchmark-value mono" style={{ fontSize: '0.75rem' }}>{val ? `${val}%` : '—'}</span>
                      </>
                    ) : (
                      <span className="benchmark-value mono" style={{ fontSize: '1.1rem', fontWeight: 800, color: bench.color }}>
                        {val || '—'}
                      </span>
                    )}
                  </div>
                );
              })}

              {/* Key Specs */}
              <div className="section-divider" />
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.78rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Context</span>
                  <span className="mono" style={{ fontWeight: 600 }}>{model.specs.contextWindowDisplay.split(' ')[0]}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Pricing (In/Out)</span>
                  <span className="mono" style={{ fontWeight: 600, color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'inherit' }}>
                    {model.pricing.isFreeTier ? 'Free Available' : `$${model.pricing.inputPer1M} / $${model.pricing.outputPer1M}`}
                  </span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Reasoning</span>
                  <span style={{ fontWeight: 600 }}>{model.specs.reasoningCapability}</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between' }}>
                  <span style={{ color: 'var(--text-muted)' }}>Speed</span>
                  <span className="mono" style={{ fontWeight: 600 }}>{model.benchmarks.tokensPerSecond || '—'} tok/s</span>
                </div>
              </div>

              {/* View Full */}
              <button className="btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 'auto' }} onClick={() => onOpenModel(model.id)}>
                Full Details <ChevronRight size={14} />
              </button>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">
          <Sparkles size={36} style={{ color: 'var(--accent-blue)' }} />
          <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>No Models Selected</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
            Pick a showdown preset above or add models to compare.
          </p>
          <button className="btn-primary" style={{ marginTop: '0.5rem' }} onClick={() => handleApplyPreset(['gpt-5-6-sol', 'claude-fable-5', 'gemini-3-7-flash'])}>
            Load 2026 Flagships
          </button>
        </div>
      )}
    </div>
  );
};
