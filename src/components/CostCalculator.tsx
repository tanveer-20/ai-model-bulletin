import { useState } from 'react';
import { Sparkles, DollarSign, CheckCircle2, Info } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { formatPricingPair } from '../utils/formatters';

interface CostCalculatorProps {
  models: ModelEntry[];
}

export const CostCalculator: React.FC<CostCalculatorProps> = ({ models }) => {
  const [promptTokensM, setPromptTokensM] = useState<number>(5); // 5 Million input tokens / month
  const [outputTokensM, setOutputTokensM] = useState<number>(1); // 1 Million output tokens / month

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
      {/* Zero Cost Advice Card */}
      <div className="dossier-card" style={{ borderLeft: '4px solid var(--accent-emerald)', background: 'var(--bg-secondary)' }}>
        <h4 style={{ color: 'var(--accent-emerald)' }}>
          <Sparkles size={18} />
          <span>Zero-Cost Personal Setup Guide (100% Free AI Stack)</span>
        </h4>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          You can run an elite, frontier-grade AI stack with <strong>$0.00 monthly cost</strong> using these zero-cost methods:
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))', gap: '0.75rem', marginTop: '0.5rem' }}>
          <div style={{ background: 'var(--bg-card)', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <strong style={{ color: '#4285F4', fontSize: '0.825rem' }}>1. Google AI Studio (Free Frontier)</strong>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Gemini 3.7 Flash & 2.0 Pro provide up to 15 Requests Per Minute (RPM) completely free for developers without needing a credit card.
            </p>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <strong style={{ color: '#0EA5E9', fontSize: '0.825rem' }}>2. Ollama Local Offline Weights</strong>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              Run Qwen 2.5 Coder 32B, DeepSeek R1 (distilled), Phi-4, and Llama 3.3 100% offline on your own PC hardware with zero API subscriptions.
            </p>
          </div>
          <div style={{ background: 'var(--bg-card)', padding: '0.75rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)' }}>
            <strong style={{ color: '#818CF8', fontSize: '0.825rem' }}>3. OpenRouter Free Endpoints</strong>
            <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              OpenRouter offers free endpoints (<code>:free</code> suffix) for multiple top models like DeepSeek, Qwen, and Llama with zero cost.
            </p>
          </div>
        </div>
      </div>

      {/* Calculator Main Grid */}
      <div className="calculator-grid">
        {/* Left Controls */}
        <div className="calc-sidebar">
          <h3 style={{ fontSize: '1.1rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <DollarSign size={18} style={{ color: 'var(--accent-emerald)' }} />
            <span>Usage Estimator</span>
          </h3>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.825rem' }}>
              <label>Monthly Prompt (Input) Tokens</label>
              <strong className="mono">{promptTokensM} Million</strong>
            </div>
            <input
              type="range"
              min="0.5"
              max="50"
              step="0.5"
              value={promptTokensM}
              onChange={(e) => setPromptTokensM(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-blue)' }}
            />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              ~{Math.round(promptTokensM * 750000).toLocaleString()} words read / month
            </span>
          </div>

          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.825rem' }}>
              <label>Monthly Completion (Output) Tokens</label>
              <strong className="mono">{outputTokensM} Million</strong>
            </div>
            <input
              type="range"
              min="0.1"
              max="20"
              step="0.1"
              value={outputTokensM}
              onChange={(e) => setOutputTokensM(parseFloat(e.target.value))}
              style={{ width: '100%', accentColor: 'var(--accent-indigo)' }}
            />
            <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>
              ~{Math.round(outputTokensM * 750000).toLocaleString()} words generated / month
            </span>
          </div>

          <div style={{ background: 'var(--bg-secondary)', padding: '0.85rem', borderRadius: 'var(--radius-md)', border: '1px solid var(--border-subtle)', display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', fontSize: '0.75rem', fontWeight: 700, color: 'var(--accent-blue)' }}>
              <Info size={14} />
              <span>Prompt Caching Savings</span>
            </div>
            <p style={{ fontSize: '0.725rem', color: 'var(--text-secondary)' }}>
              Models like DeepSeek, Gemini, and Claude offer up to 75-90% discounts on cached prompt prefixes (e.g. system prompts & repository files).
            </p>
          </div>
        </div>

        {/* Right Comparison Table */}
        <div className="calc-results-table">
          <table className="calc-table">
            <thead>
              <tr>
                <th>Model</th>
                <th>Rate / 1M (In / Out)</th>
                <th>Estimated Monthly Cost</th>
                <th>Free Tier Status</th>
              </tr>
            </thead>
            <tbody>
              {models.map((model) => {
                const totalCost = (promptTokensM * model.pricing.inputPer1M) + (outputTokensM * model.pricing.outputPer1M);
                const isZeroCost = model.pricing.isFreeTier;

                return (
                  <tr key={model.id}>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <div 
                          style={{ width: 8, height: 8, borderRadius: '50%', backgroundColor: model.creatorLogoColor }} 
                        />
                        <div>
                          <strong>{model.name}</strong>
                          <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>{model.creator}</div>
                        </div>
                      </div>
                    </td>
                    <td className="mono">
                      {formatPricingPair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}
                    </td>
                    <td>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                        <strong 
                          className="mono" 
                          style={{ 
                            fontSize: '1rem', 
                            color: totalCost < 1 ? 'var(--accent-emerald)' : totalCost > 15 ? 'var(--accent-rose)' : 'inherit' 
                          }}
                        >
                          ${totalCost.toFixed(2)} / mo
                        </strong>
                      </div>
                    </td>
                    <td>
                      {isZeroCost ? (
                        <span className="pricing-badge free" style={{ fontSize: '0.75rem' }}>
                          <CheckCircle2 size={13} />
                          <span>100% Free Option</span>
                        </span>
                      ) : (
                        <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                          Pay-per-token API
                        </span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
