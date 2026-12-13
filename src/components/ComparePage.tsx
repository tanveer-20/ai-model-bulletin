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
import { formatTokenPrice, formatPublishedPricePair } from '../utils/formatters';
import { measurementValue } from '../domain/measurements';
import { pickWinner } from '../domain/compare/rows';
import { buildShowdownPresets, type PresetId } from '../domain/compare/presets';
import { MeasurementValue } from './MeasurementValue';
import { CompareMatrix } from './CompareMatrix';
import './CompareMatrix.css';

interface ComparePageProps {
  allModels: ModelEntry[];
  comparingIds: string[];
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onOpenModel: (id: string) => void;
}

const BENCHMARK_ROWS = [
  { key: 'sweBench' as const, label: 'SWE-bench Verified', color: 'var(--accent-emerald)', max: 100, isPercent: true },
  { key: 'chatbotArenaElo' as const, label: 'Chatbot Arena Elo', color: 'var(--accent-amber)', max: 1550, isPercent: false },
  { key: 'math500' as const, label: 'MATH-500 Reasoning', color: 'var(--accent-indigo)', max: 100, isPercent: true },
  { key: 'gpqaDiamond' as const, label: 'GPQA Diamond (PhD Level)', color: 'var(--accent-blue)', max: 100, isPercent: true },
  { key: 'mmluPro' as const, label: 'MMLU-Pro Multi-discipline', color: 'var(--accent-purple)', max: 100, isPercent: true },
  { key: 'tokensPerSecond' as const, label: 'Generation Speed (tok/s)', color: 'var(--accent-emerald)', max: 160, isPercent: false },
];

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
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsDropdownOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    if (isDropdownOpen) {
      document.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isDropdownOpen]);

  const presets = useMemo(() => buildShowdownPresets(allModels), [allModels]);
  const presetIds = (id: PresetId) => presets.find((preset) => preset.id === id)?.modelIds ?? [];

  const handleApplyPreset = (ids: string[]) => {
    onClearCompare();
    ids.forEach((id) => onToggleCompare(id));
  };

  // Calculate winner model ID for each benchmark (reusing domain pickWinner so
  // unknown readings and ties never receive a false LEADER badge)
  const winners = useMemo(() => {
    const map: Record<string, string | null> = {};
    if (selectedModels.length < 2) return map;

    BENCHMARK_ROWS.forEach((bench) => {
      const winnerIndex = pickWinner(
        selectedModels.map((m) => measurementValue(m.benchmarks[bench.key]) ?? null),
        true
      );
      map[bench.key] = winnerIndex !== null ? selectedModels[winnerIndex].id : null;
    });

    return map;
  }, [selectedModels]);

  const filteredDropdownModels = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return allModels
      .filter((m) => !comparingIds.includes(m.id))
      .filter(
        (m) =>
          !query ||
          m.name.toLowerCase().includes(query) ||
          m.creator.toLowerCase().includes(query) ||
          (m.badge || '').toLowerCase().includes(query)
      )
      .slice(0, 10);
  }, [allModels, comparingIds, searchQuery]);

  return (
    <div className="feed-page">
      {/* Header */}
      <div className="feed-header">
        <div>
          <div className="u-flex u-items-center" style={{ gap: '0.6rem' }}>
            <GitCompare size={22} />
            <h1 className="u-text-4xl u-heavy u-ls-tighter">
              Model Showdown
            </h1>
            <span className="count-pill" style={{ color: 'var(--text-secondary)', background: 'var(--bg-tertiary)', borderColor: 'var(--border-subtle)' }}>
              <span>{selectedModels.length}/3 RELEASES</span>
            </span>
          </div>
          <p className="u-muted" style={{ fontSize: '0.82rem', marginTop: '0.2rem' }}>
            A side-by-side of coding scores, reasoning limits and cost.
          </p>
        </div>

        {selectedModels.length > 0 && (
          <button
            className="btn-secondary u-text-sm u-gap-6px"
            onClick={onClearCompare}
            
          >
            <Trash2 size={14} />
            <span>Clear comparison</span>
          </button>
        )}
      </div>

      {/* Showdown Presets */}
      <div className="u-flex u-column u-gap-2 u-mb-5">
        <div className="u-flex u-gap-2 u-wrap">
          <button
            className="pill-btn u-inline-flex u-items-center u-gap-6px"
            onClick={() => handleApplyPreset(presetIds('frontier'))}
            disabled={presetIds('frontier').length === 0}
          >
            <Sparkles size={14} />
            <span>Frontier Titans</span>
          </button>

          <button
            className="pill-btn u-inline-flex u-items-center u-gap-6px"
            onClick={() => handleApplyPreset(presetIds('open-weight'))}
            disabled={presetIds('open-weight').length === 0}
          >
            <Layers size={14} />
            <span>Open Weights Giants</span>
          </button>

          <button
            className="pill-btn u-inline-flex u-items-center u-gap-6px"
            onClick={() => handleApplyPreset(presetIds('coding'))}
            disabled={presetIds('coding').length === 0}
          >
            <Code size={14} />
            <span>Autonomous Code SOTA</span>
          </button>

          <button
            className="pill-btn u-inline-flex u-items-center u-gap-6px"
            onClick={() => handleApplyPreset(presetIds('speed-cost'))}
            disabled={presetIds('speed-cost').length === 0}
          >
            <Zap size={14} />
            <span>Speed & Cost Optimizers</span>
          </button>
        </div>
      </div>

      {/* Add Model Dropdown (when < 3) */}
      {selectedModels.length < 3 && (
        <div
          ref={dropdownRef}
          className="u-flex u-items-center u-gap-3 u-radius-lg u-mb-6 u-relative" style={{ padding: '0.85rem 1.25rem', background: 'var(--bg-secondary)', border: '1px dashed var(--border-strong)' }}
        >
          <Plus size={16} className="u-muted" />
          <div className="u-relative u-flex-1">
            <input
              type="text"
              placeholder={`Add a release to compare (${selectedModels.length}/3 selected)...`}
              aria-label="Search releases to add to comparison"
              className="u-full u-radius-md u-border u-primary u-text-s" style={{ padding: '8px 36px 8px 12px', background: 'var(--bg-primary)', outline: 'none' }}
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                if (!isDropdownOpen) setIsDropdownOpen(true);
              }}
              onFocus={() => setIsDropdownOpen(true)}
              onClick={() => setIsDropdownOpen(true)}
              onKeyDown={(e) => {
                if (e.key === 'Escape') {
                  e.preventDefault();
                  setIsDropdownOpen(false);
                }
              }}
            />
            {searchQuery ? (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchQuery('')}
                className="u-bg-none u-border-none u-cursor-pointer u-muted u-flex u-items-center u-center"
                style={{ position: 'absolute', right: '8px', top: '50%', transform: 'translateY(-50%)', padding: '4px' }}
              >
                <X size={14} />
              </button>
            ) : (
              <ChevronDown
                size={15}
                className="u-muted" style={{ position: 'absolute', right: '12px', top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}
              />
            )}
          </div>

          {isDropdownOpen && (
            <div
              className="u-full u-overflow-y u-radius-lg u-flex u-column" style={{ position: 'absolute', top: 'calc(100% + 8px)', left: 0, maxHeight: '320px', background: 'var(--bg-card)', backdropFilter: 'blur(16px)', border: '1px solid var(--border-strong)', boxShadow: 'var(--shadow-modal)', zIndex: 100, padding: '8px' }}
            >
              {filteredDropdownModels.length > 0 ? (
                filteredDropdownModels.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    className="compare-dropdown-item u-radius-md u-flex u-items-center u-between u-gap-8px"
                    onClick={() => {
                      onToggleCompare(m.id);
                      setSearchQuery('');
                      setIsDropdownOpen(false);
                    }}
                  >
                    <div className="u-left-text">
                      <div className="u-bold u-primary" style={{ fontSize: '0.88rem' }}>
                        {m.name}
                      </div>
                      <div className="u-muted" style={{ fontSize: '0.74rem' }}>
                        {m.creator}{m.badge ? ` • ${m.badge}` : ''} • SWE:{' '}
                        <MeasurementValue
                          measurement={m.benchmarks.sweBench}
                          format={(value) => `${value}%`}
                        />
                      </div>
                    </div>
                    <span className="u-text-xs u-accent u-semibold">
                      + Add
                    </span>
                  </button>
                ))
              ) : (
                <div className="u-text-sm u-muted u-center-text" style={{ padding: '14px 12px' }}>
                  {searchQuery.trim()
                    ? `No matching releases found for "${searchQuery.trim()}"`
                    : 'All available releases are already selected'}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Comparison Grid */}
      {selectedModels.length > 0 ? (
        <>
          {/* A wide screen gets the comparison as a table: the attributes run
              down the side and the models across the top, so the values line
              up. A narrow screen keeps the stacked cards, because a
              three-column table does not fit on a phone. */}
          <div className="compare-wide">
            <CompareMatrix
              models={selectedModels}
              onRemove={(id) => onToggleCompare(id)}
              onOpenModel={onOpenModel}
            />
          </div>

          <div className="compare-narrow">
          <div
            className="compare-columns"
            style={{ '--compare-columns': selectedModels.length } as React.CSSProperties}
          >
          {selectedModels.map((model) => (
            <div
              key={model.id}
              className="compare-col u-flex u-column u-border u-radius-lg u-shadow-sm"
               style={{ gap: '16px', background: 'var(--bg-card)', padding: '20px' }}
            >
              {/* Card Header */}
              <div className="u-flex u-items-start u-between u-gap-8px">
                <div className="u-flex u-items-center u-gap-10px">
                  <div
                    className="model-tile-avatar u-radius-md"
                     style={{ width: 40, height: 40 }}
                  >
                    {model.creator.charAt(0)}
                  </div>
                  <div>
                    <h3 className="u-text-xl u-heavy u-ls-tight" style={{ margin: 0 }}>
                      {model.name}
                    </h3>
                    <p className="u-muted" style={{ fontSize: '0.74rem', margin: '2px 0 0' }}>
                      {model.creator} • {model.releaseDateFormatted}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  className="action-icon-btn"
                  onClick={() => onToggleCompare(model.id)}
                  title="Remove from showdown"
                  aria-label={`Remove ${model.name} from showdown`}
                  style={{ width: 28, height: 28 }}
                >
                  <X size={14} />
                </button>
              </div>

              {/* Competitive Stance */}
              <div
                className="u-border u-radius-md u-secondary" style={{ background: 'var(--bg-secondary)', padding: '10px 12px', fontSize: '0.78rem', lineHeight: 1.45 }}
              >
                <div className="u-bold u-primary" style={{ marginBottom: '3px' }}>
                  Frontier Stance
                </div>
                {model.competesWithFrontier.stance}
              </div>

              {/* Benchmarks Matrix */}
              <div className="u-flex u-column u-gap-10px">
                <div className="u-text-xs u-bold u-muted u-uppercase" style={{ letterSpacing: '0.04em' }}>
                  Key Benchmarks
                </div>

                {BENCHMARK_ROWS.map((bench) => {
                  const reading = model.benchmarks[bench.key];
                  const val = measurementValue(reading);
                  const isLeader = winners[bench.key] === model.id;
                  const percentWidth = val ? Math.min(100, (val / bench.max) * 100) : 0;

                  return (
                    <div
                      key={bench.key}
                      className="u-flex u-column" style={{ gap: '4px', background: isLeader ? 'rgba(16, 185, 129, 0.05)' : 'transparent', padding: '6px 8px', borderRadius: 'var(--radius-sm)', border: isLeader ? '1px solid rgba(16, 185, 129, 0.25)' : '1px solid transparent' }}
                    >
                      <div className="u-flex u-items-center u-between">
                        <span className="u-text-xs u-secondary">
                          {/* The form of the benchmark belongs to the reading,
                              not to the row: two releases can be measured on
                              different variants of the same benchmark. */}
                          {reading?.label ?? bench.label}
                        </span>

                        <div className="u-flex u-items-center u-gap-6px">
                          {isLeader && (
                            <span className="leader-badge">
                              <Award size={10} />
                              <span>Leader</span>
                            </span>
                          )}
                          <MeasurementValue
                            measurement={reading}
                            format={(value) => (bench.isPercent ? `${value}%` : value)}
                            className="mono tabular-nums u-text-s u-heavy"
                          />
                        </div>
                      </div>

                      {/* Visual Bar */}
                      <div
                        className="u-overflow-hidden" style={{ height: '4px', background: 'rgba(255, 255, 255, 0.06)', borderRadius: '2px' }}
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
              <div className="u-flex u-column u-gap-8px u-text-sm" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                <div className="u-text-xs u-bold u-muted u-uppercase" style={{ letterSpacing: '0.04em', marginBottom: '2px' }}>
                  Technical Architecture
                </div>

                <div className="u-flex u-between">
                  <span className="u-muted">Context Window</span>
                  <span className="mono tabular-nums u-semibold" >
                    {model.specs.contextWindowDisplay}
                  </span>
                </div>

                <div className="u-flex u-between">
                  <span className="u-muted">Architecture</span>
                  <span className="u-semibold">{model.specs.architecture}</span>
                </div>

                <div className="u-flex u-between">
                  <span className="u-muted">Reasoning Mode</span>
                  <span className="u-semibold">{model.specs.reasoningCapability}</span>
                </div>

                <div className="u-flex u-between">
                  <span className="u-muted">Pricing (In / Out)</span>
                  <span
                    className="mono tabular-nums u-bold"
                     style={{ color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'var(--text-primary)' }}
                    title={
                      model.pricing.isFreeTier
                        ? 'Free endpoint'
                        : model.pricing.inputPer1M === null || model.pricing.outputPer1M === null
                          ? 'No published price for this release.'
                          : `$${formatTokenPrice(model.pricing.inputPer1M)} Input / $${formatTokenPrice(model.pricing.outputPer1M)} Output per 1M tokens`
                    }
                  >
                    {model.pricing.isFreeTier
                      ? 'Free Endpoint Available'
                      : formatPublishedPricePair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}
                  </span>
                </div>

                <div className="u-flex u-between">
                  <span className="u-muted">License</span>
                  <span className="u-semibold">{model.specs.license}</span>
                </div>
              </div>

              {/* Strengths */}
              <div className="u-flex u-column u-gap-6px" style={{ borderTop: '1px solid var(--border-subtle)', paddingTop: '14px' }}>
                <span className="u-text-xs u-bold u-muted u-uppercase" style={{ letterSpacing: '0.04em' }}>
                  Core Strengths
                </span>
                <div className="u-flex u-wrap" style={{ gap: '4px' }}>
                  {model.strengths.slice(0, 3).map((st, i) => (
                    <span
                      key={i}
                      className="u-text-xs u-border u-secondary" style={{ padding: '2px 8px', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-xs)' }}
                    >
                      {st}
                    </span>
                  ))}
                </div>
              </div>

              {/* View the full details */}
              <button
                className="btn-primary u-full u-center u-gap-6px"
                 style={{ marginTop: 'auto' }}
                onClick={() => onOpenModel(model.id)}
              >
                <span>Full details</span>
                <ChevronRight size={14} />
              </button>
            </div>
          ))}
          </div>
          </div>
        </>
      ) : (
        <div className="empty-state u-center-text"  style={{ padding: '4rem 1.5rem' }}>
          <Sparkles size={40} style={{ margin: '0 auto 1rem' }} />
          <h3 className="u-text-2xl u-heavy" style={{ marginBottom: '0.4rem' }}>
            No releases staged for comparison
          </h3>
          <p className="u-secondary u-text-s" style={{ maxWidth: '380px', margin: '0 auto 1.5rem' }}>
            Select models from the Frontier Radar using "+ Compare", or click one of the quick showdown presets above to see a side-by-side benchmark breakdown.
          </p>
          <button
            className="btn-primary u-mx-auto"
            onClick={() => handleApplyPreset(presetIds('frontier'))}
            disabled={presetIds('frontier').length === 0}
          >
            Load Frontier Titans Showdown
          </button>
        </div>
      )}
    </div>
  );
};
