import { useState } from 'react';
import { Flame, Sparkles, Database, Zap, RefreshCw, Clock } from 'lucide-react';

interface LiveTickerProps {
  totalModels: number;
  freeCount: number;
  lastSyncTime: string;
  isSyncing: boolean;
  onRunSync: () => void;
  onFilterFree: () => void;
  onFilterReasoning: () => void;
}

export const LiveTicker: React.FC<LiveTickerProps> = ({
  totalModels,
  freeCount,
  lastSyncTime,
  isSyncing,
  onRunSync,
  onFilterFree,
  onFilterReasoning
}) => {
  const [syncToast, setSyncToast] = useState<string | null>(null);

  const handleSyncClick = () => {
    onRunSync();
    setSyncToast('Checking global APIs for fresh drops...');
    setTimeout(() => setSyncToast(null), 3000);
  };

  return (
    <div className="live-pulse-ticker animate-fade-in" style={{ flexWrap: 'wrap', gap: '0.75rem' }}>
      <div className="ticker-left" style={{ flex: 1, minWidth: 320 }}>
        <span className="ticker-tag">
          <Flame size={12} />
          <span>Past 60 Days Intelligence</span>
        </span>
        <span className="ticker-text">
          Tracking <strong>{totalModels} Frontier & Open Releases</strong> • Compare vs <strong>Anthropic (Claude 3.7)</strong> & <strong>OpenAI (o1/o3-mini/GPT-4o)</strong>
        </span>
      </div>

      <div className="ticker-stats" style={{ flexWrap: 'wrap' }}>
        <div className="stat-item" title="Live Auto-Sync Active">
          <Clock size={13} style={{ color: 'var(--accent-blue)' }} />
          <span>Sync: <strong className="stat-num">{lastSyncTime}</strong></span>
        </div>

        <button
          className="btn-secondary"
          onClick={handleSyncClick}
          disabled={isSyncing}
          style={{ fontSize: '0.72rem', padding: '0.25rem 0.6rem', height: 26, gap: '0.35rem' }}
          title="Query OpenRouter & Hugging Face for new model releases"
        >
          <RefreshCw size={12} className={isSyncing ? 'spin' : ''} style={{ color: 'var(--accent-blue)' }} />
          <span>{isSyncing ? 'Syncing...' : 'Sync Drops Today'}</span>
        </button>

        <div 
          className="stat-item" 
          style={{ cursor: 'pointer' }}
          onClick={onFilterFree}
          title="Filter 100% Free / Local Tier Models"
        >
          <Sparkles size={13} style={{ color: 'var(--accent-emerald)' }} />
          <span>100% Free: <strong className="stat-num" style={{ color: 'var(--accent-emerald)' }}>{freeCount}</strong></span>
        </div>

        <div 
          className="stat-item" 
          style={{ cursor: 'pointer' }}
          onClick={onFilterReasoning}
          title="Filter Hybrid / Reasoning Models"
        >
          <Zap size={13} style={{ color: 'var(--accent-indigo)' }} />
          <span>Reasoning SOTA: <strong className="stat-num">Active</strong></span>
        </div>

        <div className="stat-item" title="Total Curated Frontier Models">
          <Database size={13} />
          <span>Total: <strong className="stat-num">{totalModels}</strong></span>
        </div>
      </div>

      {syncToast && (
        <div style={{ width: '100%', fontSize: '0.725rem', color: 'var(--accent-blue)', background: 'var(--accent-blue-subtle)', padding: '0.2rem 0.6rem', borderRadius: 'var(--radius-sm)' }}>
          ⚡ {syncToast}
        </div>
      )}
    </div>
  );
};
