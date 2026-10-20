import { useState } from 'react';
import { X, Plus, Sparkles } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { cleanPriceNumber } from '../utils/formatters';
import { creatorIdForName, getCreator } from '../domain/creators';

interface AddCustomModelModalProps {
  onClose: () => void;
  onAddModel: (model: ModelEntry) => void;
}

export const AddCustomModelModal: React.FC<AddCustomModelModalProps> = ({
  onClose,
  onAddModel
}) => {
  const [name, setName] = useState('');
  const [creatorInput, setCreatorInput] = useState('Google');
  const [version, setVersion] = useState('1.0');
  const [predecessor, setPredecessor] = useState('');
  const [badge, setBadge] = useState('New Release');
  const [headline, setHeadline] = useState('');
  const [beatsHighlight, setBeatsHighlight] = useState('');
  const [vsFrontierStance, setVsFrontierStance] = useState('');
  const [contextWindow, setContextWindow] = useState('128,000 tokens (128k)');
  const [inputPrice, setInputPrice] = useState('0.20');
  const [outputPrice, setOutputPrice] = useState('0.80');
  const [isFreeTier, setIsFreeTier] = useState(true);
  const [freeDetails, setFreeDetails] = useState('Free tier available on web & local weights');
  const [sweBench, setSweBench] = useState('');
  const [math500, setMath500] = useState('');
  const [elo, setElo] = useState('');
  const [playgroundLink, setPlaygroundLink] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;

    // The creator is resolved through the registry, so a model added here is
    // filed under exactly the same lab as the same model seen elsewhere.
    const creator = getCreator(creatorIdForName(creatorInput));

    const newModel: ModelEntry = {
      id: `custom-${Date.now()}`,
      stableId: `custom:${Date.now()}`,
      name: name.trim(),
      creator: creator.displayName,
      creatorLogoColor: creator.color,
      version: version.trim() || '1.0',
      releaseDate: new Date().toISOString().split('T')[0],
      releaseDateFormatted: 'Recent',
      predecessor: predecessor.trim() || 'Previous Model',
      badge: badge.trim() || 'Custom Added',
      isNew: true,
      categories: ['frontier', 'reasoning'],
      headline: headline.trim() || 'Newly released AI model.',
      summaryPoints: [
        headline.trim() || 'Newly tracked custom AI model.',
        `Predecessor: ${predecessor || 'None'}`,
        isFreeTier ? '100% Free / Local tier available' : 'Commercial API pricing'
      ],
      beatsPredecessor: {
        highlight: beatsHighlight.trim() || 'Performance and efficiency gains over predecessor.',
        keyGains: ['Improved reasoning benchmark accuracy', 'Lower latency and better instruction following'],
        benchmarkDelta: 'Substantial upgrade across core tasks'
      },
      competesWithFrontier: {
        stance: vsFrontierStance.trim() || 'Competitive against current frontier standards.',
        vsAnthropic: 'Strong competition in developer tasks and multi-turn chat.',
        vsOpenAI: 'Alternative high-efficiency architecture.',
        keyDifferentiator: 'Optimized intelligence-to-cost ratio.'
      },
      specs: {
        parameters: 'Custom',
        architecture: 'Transformer / MoE',
        contextWindowTokens: 128000,
        contextWindowDisplay: contextWindow,
        maxOutputTokens: 8192,
        reasoningCapability: 'Standard',
        modality: 'Text, Code',
        license: isFreeTier ? 'Open Weights' : 'API License'
      },
      pricing: {
        inputPer1M: cleanPriceNumber(parseFloat(inputPrice)),
        outputPer1M: cleanPriceNumber(parseFloat(outputPrice)),
        isFreeTier,
        freeTierDetails: freeDetails
      },
      benchmarks: {
        sweBench: sweBench ? parseFloat(sweBench) : undefined,
        math500: math500 ? parseFloat(math500) : undefined,
        chatbotArenaElo: elo ? parseInt(elo) : undefined,
        tokensPerSecond: 80
      },
      strengths: ['High performance', 'Cost-effective'],
      weaknesses: ['Recently launched - community evaluations ongoing'],
      bestFor: ['General development', 'Reasoning and code synthesis'],
      links: {
        playground: playgroundLink.trim() || undefined
      },
      isUserAdded: true
    };

    onAddModel(newModel);
    onClose();
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-content animate-slide-up" onClick={(e) => e.stopPropagation()} style={{ maxWidth: 640 }}>
        <div className="modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={18} style={{ color: 'var(--accent-blue)' }} />
            <h3 style={{ fontSize: '1.15rem', fontWeight: 700 }}>Add New AI Model Drop</h3>
          </div>
          <button className="action-icon-btn" onClick={onClose}>
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1.2rem', padding: '1.5rem', overflowY: 'auto', maxHeight: '75vh' }}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Model Name *
              </label>
              <input
                type="text"
                required
                className="search-input"
                placeholder="e.g. Gemini 3.8 Flash or Qwen 3 Max"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Creator / Lab
              </label>
              <select
                className="search-input"
                value={creatorInput}
                onChange={(e) => setCreatorInput(e.target.value)}
              >
                <option value="Google">Google</option>
                <option value="Anthropic">Anthropic</option>
                <option value="OpenAI">OpenAI</option>
                <option value="DeepSeek">DeepSeek</option>
                <option value="xAI">xAI</option>
                <option value="Alibaba">Alibaba</option>
                <option value="Meta">Meta</option>
                <option value="Moonshot">Moonshot AI</option>
                <option value="Mistral">Mistral AI</option>
                <option value="Microsoft">Microsoft</option>
                <option value="Community">Other / Open Source</option>
              </select>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Predecessor Model
              </label>
              <input
                type="text"
                className="search-input"
                placeholder="e.g. Gemini 3.7 Flash or Qwen 2.5"
                value={predecessor}
                onChange={(e) => setPredecessor(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Badge / Tagline
              </label>
              <input
                type="text"
                className="search-input"
                placeholder="e.g. Hybrid Reasoning SOTA"
                value={badge}
                onChange={(e) => setBadge(e.target.value)}
              />
            </div>
          </div>

          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
              Headline Summary
            </label>
            <input
              type="text"
              className="search-input"
              placeholder="What makes this release significant in 1 sentence..."
              value={headline}
              onChange={(e) => setHeadline(e.target.value)}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--accent-blue)', display: 'block', marginBottom: '0.3rem', fontWeight: 600 }}>
              How It Beats Its Predecessor
            </label>
            <textarea
              className="notes-input-area"
              style={{ minHeight: 60 }}
              placeholder="e.g. 2x faster token generation, +25% on coding benchmarks, lower hallucination rate..."
              value={beatsHighlight}
              onChange={(e) => setBeatsHighlight(e.target.value)}
            />
          </div>

          <div>
            <label style={{ fontSize: '0.78rem', color: 'var(--accent-indigo)', display: 'block', marginBottom: '0.3rem', fontWeight: 600 }}>
              Frontier Stance vs OpenAI & Anthropic
            </label>
            <textarea
              className="notes-input-area"
              style={{ minHeight: 60 }}
              placeholder="e.g. Beats Claude 3.5 on speed and cost; matches o3-mini in coding while providing 2M context..."
              value={vsFrontierStance}
              onChange={(e) => setVsFrontierStance(e.target.value)}
            />
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '0.75rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                SWE-bench (%)
              </label>
              <input
                type="number"
                step="0.1"
                className="search-input"
                placeholder="e.g. 70.3"
                value={sweBench}
                onChange={(e) => setSweBench(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                MATH-500 (%)
              </label>
              <input
                type="number"
                step="0.1"
                className="search-input"
                placeholder="e.g. 96.2"
                value={math500}
                onChange={(e) => setMath500(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Chatbot Arena Elo
              </label>
              <input
                type="number"
                className="search-input"
                placeholder="e.g. 1395"
                value={elo}
                onChange={(e) => setElo(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Input Price ($ / 1M tokens)
              </label>
              <input
                type="number"
                step="0.01"
                className="search-input"
                value={inputPrice}
                onChange={(e) => setInputPrice(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Output Price ($ / 1M tokens)
              </label>
              <input
                type="number"
                step="0.01"
                className="search-input"
                value={outputPrice}
                onChange={(e) => setOutputPrice(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Version
              </label>
              <input
                type="text"
                className="search-input"
                placeholder="e.g. 3.7 Flash or 1.0"
                value={version}
                onChange={(e) => setVersion(e.target.value)}
              />
            </div>

            <div>
              <label style={{ fontSize: '0.78rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
                Context Window
              </label>
              <input
                type="text"
                className="search-input"
                placeholder="e.g. 128,000 tokens (128k)"
                value={contextWindow}
                onChange={(e) => setContextWindow(e.target.value)}
              />
            </div>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <input
              type="checkbox"
              id="freeTierCheck"
              checked={isFreeTier}
              onChange={(e) => setIsFreeTier(e.target.checked)}
              style={{ accentColor: 'var(--accent-emerald)', width: 16, height: 16 }}
            />
            <label htmlFor="freeTierCheck" style={{ fontSize: '0.825rem', color: 'var(--text-primary)', cursor: 'pointer' }}>
              Has 100% Free / Local Execution Tier (e.g. Google AI Studio, Ollama, OpenRouter free)
            </label>
          </div>

          {isFreeTier && (
            <div>
              <label style={{ fontSize: '0.75rem', color: 'var(--accent-emerald)', display: 'block', marginBottom: '0.3rem' }}>
                Free Tier Details & Access Method
              </label>
              <input
                type="text"
                className="search-input"
                placeholder="e.g. Free Tier on Google AI Studio / Ollama local weights"
                value={freeDetails}
                onChange={(e) => setFreeDetails(e.target.value)}
              />
            </div>
          )}

          <div>
            <label style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'block', marginBottom: '0.3rem' }}>
              Free Playground or Announcement Link
            </label>
            <input
              type="url"
              className="search-input"
              placeholder="https://..."
              value={playgroundLink}
              onChange={(e) => setPlaygroundLink(e.target.value)}
            />
          </div>

          <div className="modal-footer" style={{ padding: '1rem 0 0 0', background: 'transparent' }}>
            <button type="button" className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button type="submit" className="btn-primary">
              <Plus size={15} />
              <span>Save & Track Model</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
