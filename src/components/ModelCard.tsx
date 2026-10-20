import { useState } from 'react';
import { 
  TrendingUp, 
  Sparkles, 
  ExternalLink, 
  FileText, 
  Check, 
  Star, 
  Layers, 
  Cpu, 
  ShieldCheck, 
  ChevronDown, 
  ChevronUp 
} from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { formatTokenPrice, formatPricingPair, formatContextWindow } from '../utils/formatters';

interface ModelCardProps {
  model: ModelEntry;
  isBookmarked: boolean;
  isComparing: boolean;
  onToggleBookmark: (id: string) => void;
  onToggleCompare: (id: string) => void;
  onOpenDossier: (model: ModelEntry) => void;
}

export const ModelCard: React.FC<ModelCardProps> = ({
  model,
  isBookmarked,
  isComparing,
  onToggleBookmark,
  onToggleCompare,
  onOpenDossier
}) => {
  const [showFullShowdown, setShowFullShowdown] = useState(false);

  return (
    <div className="model-card animate-fade-in">
      {/* Top Header */}
      <div className="card-header">
        <div className="creator-group">
          <div 
            className="creator-avatar" 
            style={{ backgroundColor: model.creatorLogoColor }}
            title={model.creator}
          >
            {model.creator.charAt(0)}
          </div>
          <div className="model-title-block">
            <h3>
              {model.name}
              {model.isNew && (
                <span className="tag-badge new">NEW</span>
              )}
            </h3>
            <span className="creator-name">
              {model.creator} • {model.releaseDateFormatted}
            </span>
          </div>
        </div>

        <div className="card-top-badges">
          <span className="tag-badge badge-pill">
            {model.badge}
          </span>
          <button
            className="action-icon-btn"
            style={{ width: 28, height: 28 }}
            onClick={() => onToggleBookmark(model.id)}
            title={isBookmarked ? 'Remove from saved notes' : 'Bookmark model'}
          >
            <Star 
              size={14} 
              style={{ 
                fill: isBookmarked ? 'var(--accent-amber)' : 'none', 
                color: isBookmarked ? 'var(--accent-amber)' : 'var(--text-muted)' 
              }} 
            />
          </button>
        </div>
      </div>

      {/* Headline */}
      <p className="card-headline">
        {model.headline}
      </p>

      {/* Intelligence Box 1: Beats Predecessor */}
      <div className="intelligence-box beats-prev">
        <div className="box-title">
          <TrendingUp size={13} />
          <span>Why It Beats {model.predecessor || 'Previous Version'}</span>
        </div>
        <p className="box-body">
          {model.beatsPredecessor.highlight}
        </p>
      </div>

      {/* Intelligence Box 2: Frontier Compete vs OpenAI & Anthropic */}
      <div className="intelligence-box vs-frontier">
        <div 
          className="box-title" 
          style={{ cursor: 'pointer', justifyContent: 'space-between' }}
          onClick={() => setShowFullShowdown(!showFullShowdown)}
          title="Click to view detailed head-to-head vs Claude and GPT"
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
            <ShieldCheck size={13} />
            <span>Frontier Showdown: vs OpenAI & Anthropic</span>
          </div>
          {showFullShowdown ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        </div>
        <p className="box-body">
          {model.competesWithFrontier.stance}
        </p>
        
        {showFullShowdown && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', marginTop: '0.4rem', paddingTop: '0.4rem', borderTop: '1px solid rgba(129, 140, 248, 0.2)', fontSize: '0.75rem' }}>
            <div>
              <strong style={{ color: '#D97706' }}>vs Anthropic (Claude 3.7):</strong> {model.competesWithFrontier.vsAnthropic}
            </div>
            <div>
              <strong style={{ color: '#10A37F' }}>vs OpenAI (o1 / o3-mini / GPT-4o):</strong> {model.competesWithFrontier.vsOpenAI}
            </div>
          </div>
        )}
      </div>

      {/* Benchmarks Mini Grid */}
      <div className="benchmark-mini-row">
        <div className="bench-cell">
          <span className="bench-label">SWE-bench</span>
          <span className="bench-val" style={{ color: model.benchmarks.sweBench && model.benchmarks.sweBench > 60 ? 'var(--accent-emerald)' : 'inherit' }}>
            {model.benchmarks.sweBench ? `${model.benchmarks.sweBench}%` : '—'}
          </span>
        </div>

        <div className="bench-cell">
          <span className="bench-label">MATH-500</span>
          <span className="bench-val" style={{ color: model.benchmarks.math500 && model.benchmarks.math500 > 90 ? 'var(--accent-indigo)' : 'inherit' }}>
            {model.benchmarks.math500 ? `${model.benchmarks.math500}%` : '—'}
          </span>
        </div>

        <div className="bench-cell">
          <span className="bench-label">Arena Elo</span>
          <span className="bench-val" style={{ color: model.benchmarks.chatbotArenaElo && model.benchmarks.chatbotArenaElo > 1380 ? 'var(--accent-amber)' : 'inherit' }}>
            {model.benchmarks.chatbotArenaElo || '—'}
          </span>
        </div>

        <div className="bench-cell">
          <span className="bench-label">Context</span>
          <span className="bench-val">
            {formatContextWindow(model.specs.contextWindowTokens)}
          </span>
        </div>
      </div>

      {/* Footer Specs & Action Buttons */}
      <div className="card-footer-info">
        <div className="pricing-badge-group">
          {model.pricing.isFreeTier ? (
            <span className="pricing-badge free">
              <Sparkles size={12} />
              <span>Free Tier / Local</span>
            </span>
          ) : (
            <span
              className="pricing-badge"
              title={`$${formatTokenPrice(model.pricing.inputPer1M)} Input / $${formatTokenPrice(model.pricing.outputPer1M)} Output per 1M tokens`}
            >
              <Cpu size={12} />
              <span>{formatPricingPair(model.pricing.inputPer1M, model.pricing.outputPer1M, ' / ')}</span>
            </span>
          )}
        </div>

        <div className="card-actions">
          <button
            className={`action-btn-sm ${isComparing ? 'active-compare' : ''}`}
            onClick={() => onToggleCompare(model.id)}
            title="Compare side-by-side in Arena"
          >
            {isComparing ? <Check size={13} /> : <Layers size={13} />}
            <span>{isComparing ? 'Comparing' : 'Compare'}</span>
          </button>

          <button
            className="action-btn-sm"
            onClick={() => onOpenDossier(model)}
            title="Open complete intelligence dossier"
          >
            <FileText size={13} />
            <span>Dossier</span>
          </button>

          {model.links.playground && (
            <a
              href={model.links.playground}
              target="_blank"
              rel="noreferrer"
              className="action-btn-sm"
              title="Open direct free playground"
            >
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
};
