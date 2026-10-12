import { 
  Plus, 
  Trash2, 
  Sparkles, 
  Check, 
  Layers 
} from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { formatPricingPair } from '../utils/formatters';

interface ComparisonArenaProps {
  allModels: ModelEntry[];
  comparingIds: string[];
  onToggleCompare: (id: string) => void;
  onClearCompare: () => void;
  onOpenDossier: (model: ModelEntry) => void;
}

export const ComparisonArena: React.FC<ComparisonArenaProps> = ({
  allModels,
  comparingIds,
  onToggleCompare,
  onClearCompare,
  onOpenDossier
}) => {
  const selectedModels = allModels.filter((m) => comparingIds.includes(m.id));

  // Quick Presets
  const handleApplyPreset = (ids: string[]) => {
    onClearCompare();
    ids.forEach((id) => onToggleCompare(id));
  };

  return (
    <div className="arena-container animate-fade-in">
      {/* Selector & Presets Bar */}
      <div className="arena-selector-bar">
        <div className="arena-select-group">
          <span style={{ fontSize: '0.85rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Layers size={16} style={{ color: 'var(--accent-blue)' }} />
            <span>Comparing ({selectedModels.length}/3 Models):</span>
          </span>

          {selectedModels.map((m) => (
            <span
              key={m.id}
              className="tag-badge badge-pill"
              style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', padding: '0.3rem 0.6rem' }}
            >
              <span>{m.name}</span>
              <button
                onClick={() => onToggleCompare(m.id)}
                style={{ display: 'flex', alignItems: 'center' }}
                title="Remove from comparison"
              >
                &times;
              </button>
            </span>
          ))}

          {selectedModels.length === 0 && (
            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
              Select up to 3 models below or pick a showdown preset.
            </span>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>2026 Showdown Presets:</span>
          <button
            className="pill-btn"
            onClick={() => handleApplyPreset(['gpt-5-6-sol', 'claude-fable-5', 'gemini-3-7-flash'])}
          >
            👑 2026 Frontier Flagships (GPT-5.6 Sol vs Claude Fable 5 vs Gemini 3.7)
          </button>
          <button
            className="pill-btn"
            onClick={() => handleApplyPreset(['kimi-k3', 'qwen-3-8-max', 'deepseek-r2'])}
          >
            🔓 2026 Multi-Trillion Open Weights (Kimi K3 vs Qwen 3.8 vs DeepSeek R2)
          </button>
          <button
            className="pill-btn"
            onClick={() => handleApplyPreset(['claude-fable-5', 'grok-4-6', 'gpt-5-6-sol'])}
          >
            ⚡ Autonomous Agent Coding Stamina
          </button>

          {selectedModels.length > 0 && (
            <button className="btn-secondary" onClick={onClearCompare} style={{ padding: '0.3rem 0.6rem', fontSize: '0.75rem' }}>
              <Trash2 size={13} />
              <span>Clear</span>
            </button>
          )}
        </div>
      </div>

      {/* Model Selection Dropdown if < 3 */}
      {selectedModels.length < 3 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem 1rem', background: 'var(--bg-secondary)', borderRadius: 'var(--radius-md)', border: '1px dashed var(--border-strong)' }}>
          <Plus size={16} style={{ color: 'var(--text-muted)' }} />
          <span style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>Add another model to compare:</span>
          <select
            className="select-control"
            style={{ maxWidth: 320 }}
            onChange={(e) => {
              if (e.target.value) {
                onToggleCompare(e.target.value);
                e.target.value = '';
              }
            }}
            value=""
            aria-label="Add model to comparison"
          >
            <option value="" disabled>Select model...</option>
            {allModels
              .filter((m) => !comparingIds.includes(m.id))
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.creator}: {m.name} ({m.badge})
                </option>
              ))}
          </select>
        </div>
      )}

      {/* Side-by-Side Comparison Columns */}
      {selectedModels.length > 0 ? (
        <div className="arena-grid">
          {selectedModels.map((model) => (
            <div key={model.id} className="arena-column">
              {/* Header */}
              <div className="arena-col-header">
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <span className="creator-name" style={{ color: model.creatorLogoColor, fontWeight: 700 }}>
                    {model.creator}
                  </span>
                  <button
                    className="action-icon-btn"
                    style={{ width: 24, height: 24 }}
                    onClick={() => onToggleCompare(model.id)}
                    title="Remove from comparison"
                  >
                    &times;
                  </button>
                </div>
                <h3 style={{ fontSize: '1.2rem', fontWeight: 800, marginTop: '0.25rem' }}>
                  {model.name}
                </h3>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  {model.badge} • Released {model.releaseDateFormatted}
                </p>
                <div style={{ marginTop: '0.75rem' }}>
                  <button className="btn-secondary" style={{ width: '100%', justifyContent: 'center' }} onClick={() => onOpenDossier(model)}>
                    Open Full Dossier
                  </button>
                </div>
              </div>

              {/* Benchmarks Bars */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Key Benchmarks (SWE-bench & STEM)
                </span>

                <div className="bench-bar-item">
                  <div className="bench-bar-header">
                    <span>SWE-bench Verified (Code)</span>
                    <strong className="mono">{model.benchmarks.sweBench ? `${model.benchmarks.sweBench}%` : 'N/A'}</strong>
                  </div>
                  <div className="bench-bar-track">
                    <div className="bench-bar-fill" style={{ width: `${model.benchmarks.sweBench || 0}%`, background: 'var(--accent-emerald)' }} />
                  </div>
                </div>

                <div className="bench-bar-item">
                  <div className="bench-bar-header">
                    <span>MATH-500 (Competition Math)</span>
                    <strong className="mono">{model.benchmarks.math500 ? `${model.benchmarks.math500}%` : 'N/A'}</strong>
                  </div>
                  <div className="bench-bar-track">
                    <div className="bench-bar-fill" style={{ width: `${model.benchmarks.math500 || 0}%`, background: 'var(--accent-indigo)' }} />
                  </div>
                </div>

                <div className="bench-bar-item">
                  <div className="bench-bar-header">
                    <span>GPQA Diamond (PhD Logic)</span>
                    <strong className="mono">{model.benchmarks.gpqaDiamond ? `${model.benchmarks.gpqaDiamond}%` : 'N/A'}</strong>
                  </div>
                  <div className="bench-bar-track">
                    <div className="bench-bar-fill" style={{ width: `${model.benchmarks.gpqaDiamond || 0}%`, background: 'var(--accent-blue)' }} />
                  </div>
                </div>

                <div className="bench-bar-item">
                  <div className="bench-bar-header">
                    <span>Chatbot Arena Elo</span>
                    <strong className="mono">{model.benchmarks.chatbotArenaElo || 'N/A'}</strong>
                  </div>
                  <div className="bench-bar-track">
                    <div className="bench-bar-fill" style={{ width: `${Math.min(100, (((model.benchmarks.chatbotArenaElo || 1350) - 1350) / 150) * 100)}%`, background: 'var(--accent-amber)' }} />
                  </div>
                </div>
              </div>

              {/* Specs Breakdown */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Specifications
                </span>
                <table className="specs-table">
                  <tbody>
                    <tr>
                      <td>Parameters</td>
                      <td>{model.specs.parameters}</td>
                    </tr>
                    <tr>
                      <td>Context Window</td>
                      <td>{model.specs.contextWindowDisplay}</td>
                    </tr>
                    <tr>
                      <td>Reasoning Mode</td>
                      <td>{model.specs.reasoningCapability}</td>
                    </tr>
                    <tr>
                      <td>1M Tokens (In/Out)</td>
                      <td>{formatPricingPair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}</td>
                    </tr>
                    <tr>
                      <td>Free / Local Access</td>
                      <td style={{ color: model.pricing.isFreeTier ? 'var(--accent-emerald)' : 'inherit' }}>
                        {model.pricing.isFreeTier ? 'Yes (100% Free Available)' : 'Paid / Sub Only'}
                      </td>
                    </tr>
                    <tr>
                      <td>License</td>
                      <td>{model.specs.license}</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Differentiator vs OpenAI & Anthropic */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem', background: 'var(--bg-secondary)', padding: '0.75rem', borderRadius: 'var(--radius-md)' }}>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--accent-indigo)' }}>
                  Frontier Stance vs Flagships
                </span>
                <p style={{ fontSize: '0.78rem', color: 'var(--text-primary)', lineHeight: 1.4 }}>
                  {model.competesWithFrontier.stance}
                </p>
                <div style={{ fontSize: '0.725rem', marginTop: '0.25rem', color: 'var(--text-secondary)' }}>
                  <div><strong style={{ color: '#D97706' }}>vs Claude Fable 5:</strong> {model.competesWithFrontier.vsAnthropic}</div>
                  <div style={{ marginTop: '0.15rem' }}><strong style={{ color: '#10A37F' }}>vs GPT-5.6 Sol:</strong> {model.competesWithFrontier.vsOpenAI}</div>
                </div>
              </div>

              {/* Best For */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
                <span style={{ fontSize: '0.75rem', fontWeight: 700, textTransform: 'uppercase', color: 'var(--text-muted)' }}>
                  Ideal Use Cases
                </span>
                <ul style={{ paddingLeft: '1rem', fontSize: '0.78rem', color: 'var(--text-secondary)', display: 'flex', flexDirection: 'column', gap: '0.25rem' }}>
                  {model.bestFor.slice(0, 3).map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{ padding: '4rem 2rem', textAlign: 'center', background: 'var(--bg-card)', borderRadius: 'var(--radius-lg)', border: '1px dashed var(--border-strong)' }}>
          <Sparkles size={32} style={{ color: 'var(--accent-blue)', margin: '0 auto 1rem auto' }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 700 }}>Select Models to Compare</h3>
          <p style={{ color: 'var(--text-secondary)', fontSize: '0.85rem', maxWidth: 500, margin: '0.5rem auto 1.5rem auto' }}>
            Choose up to 3 models from the catalog or click one of the preset showdowns above to compare benchmarks, pricing, and capabilities.
          </p>
          <button
            className="btn-primary"
            style={{ margin: '0 auto' }}
            onClick={() => handleApplyPreset(['gpt-5-6-sol', 'claude-fable-5', 'gemini-3-7-flash'])}
          >
            <Check size={15} />
            <span>Load 2026 Premier Flagship Showdown</span>
          </button>
        </div>
      )}
    </div>
  );
};
