import { useState, useEffect } from 'react';
import {
  RefreshCw,
  ExternalLink,
  Rss,
  Flame,
  MessageSquare,
  ArrowUpRight,
  Globe,
  AlertTriangle
} from 'lucide-react';
import type { LiveNewsStory, OpenRouterLiveModel } from '../types/model';
import { fetchLiveAINews, fetchLiveOpenRouterModels, fetchHuggingFaceTrending, type Freshness } from '../services/liveFeeds';

export const LiveWireFeed: React.FC = () => {
  const [news, setNews] = useState<LiveNewsStory[]>([]);
  const [openRouterModels, setOpenRouterModels] = useState<OpenRouterLiveModel[]>([]);
  const [hfTrending, setHfTrending] = useState<{ id: string; downloads: number; likes: number }[]>([]);
  const [freshness, setFreshness] = useState<Record<'news' | 'openrouter' | 'huggingface', Freshness>>({
    news: 'live',
    openrouter: 'live',
    huggingface: 'live',
  });
  const [loading, setLoading] = useState<boolean>(true);
  const [activeFeedTab, setActiveFeedTab] = useState<'news' | 'openrouter' | 'huggingface'>('news');
  const [filterTag, setFilterTag] = useState<string>('all');

  const loadData = async () => {
    setLoading(true);
    try {
      const [newsResult, openRouterResult, hfResult] = await Promise.allSettled([
        fetchLiveAINews(),
        fetchLiveOpenRouterModels(),
        fetchHuggingFaceTrending(),
      ]);

      if (newsResult.status === 'fulfilled') {
        setNews(newsResult.value.data);
        setFreshness((prev) => ({ ...prev, news: newsResult.value.freshness }));
      }
      if (openRouterResult.status === 'fulfilled') {
        setOpenRouterModels(openRouterResult.value.data);
        setFreshness((prev) => ({ ...prev, openrouter: openRouterResult.value.freshness }));
      }
      if (hfResult.status === 'fulfilled') {
        setHfTrending(hfResult.value.data);
        setFreshness((prev) => ({ ...prev, huggingface: hfResult.value.freshness }));
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const filteredNews = news.filter((item) => {
    if (filterTag === 'all') return true;
    return item.tag.toLowerCase() === filterTag.toLowerCase();
  });

  const activeFreshness =
    activeFeedTab === 'news'
      ? freshness.news
      : activeFeedTab === 'openrouter'
        ? freshness.openrouter
        : freshness.huggingface;

  return (
    <div className="animate-fade-in" style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
      {/* Feed Sub-Header */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: '1rem', background: 'var(--bg-secondary)', padding: '0.85rem 1.25rem', borderRadius: 'var(--radius-lg)', border: '1px solid var(--border-subtle)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            className={`pill-btn ${activeFeedTab === 'news' ? 'active' : ''}`}
            onClick={() => setActiveFeedTab('news')}
          >
            <Flame size={14} />
            <span>AI Release Wire ({news.length})</span>
          </button>

          <button
            className={`pill-btn ${activeFeedTab === 'openrouter' ? 'active' : ''}`}
            onClick={() => setActiveFeedTab('openrouter')}
          >
            <Globe size={14} />
            <span>Live OpenRouter Hub ({openRouterModels.length})</span>
          </button>

          <button
            className={`pill-btn ${activeFeedTab === 'huggingface' ? 'active' : ''}`}
            onClick={() => setActiveFeedTab('huggingface')}
          >
            <Rss size={14} />
            <span>Hugging Face Trending ({hfTrending.length})</span>
          </button>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <button
            className="btn-secondary"
            onClick={loadData}
            disabled={loading}
            style={{ fontSize: '0.78rem', padding: '0.35rem 0.75rem' }}
          >
            <RefreshCw size={13} className={loading ? 'spin' : ''} />
            <span>{loading ? 'Refreshing...' : 'Refresh Live Feed'}</span>
          </button>
        </div>
      </div>

      {/* Main Tab 1: AI News Wire */}
      {activeFeedTab === 'news' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
          {activeFreshness === 'sample' && (
            <div style={{
              display: 'flex',
              alignItems: 'center',
              gap: '0.5rem',
              padding: '0.6rem 0.85rem',
              borderRadius: 'var(--radius-md)',
              background: 'var(--accent-amber-subtle)',
              border: '1px solid rgba(245, 158, 11, 0.25)',
              color: 'var(--text-primary)',
              fontSize: '0.78rem',
              fontWeight: 600,
            }}>
              <AlertTriangle size={14} style={{ color: 'var(--accent-amber)', flexShrink: 0 }} />
              <span>Sample stories — the live feed could not be reached, so these are illustrative rather than current.</span>
            </div>
          )}
          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
            {['all', 'Model Drop', 'Open Source', 'Benchmark', 'Research', 'Ecosystem'].map((tag) => (
              <button
                key={tag}
                className={`pill-btn ${filterTag === tag ? 'active' : ''}`}
                style={{ fontSize: '0.75rem', padding: '0.25rem 0.6rem' }}
                onClick={() => setFilterTag(tag)}
              >
                {tag === 'all' ? 'All Live Stories' : tag}
              </button>
            ))}
          </div>

          <div className="news-feed-list">
            {filteredNews.map((item) => (
              <a
                key={item.id}
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="news-item-card"
              >
                <div className="news-content">
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <span className="news-tag">{item.tag}</span>
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{item.source} • {item.timeAgo}</span>
                  </div>
                  <h4 className="news-title">{item.title}</h4>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: '0.85rem' }}>
                  {item.points !== undefined && item.points > 0 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--accent-amber)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <Flame size={12} />
                      <strong>{item.points}</strong>
                    </span>
                  )}
                  {item.commentsCount !== undefined && item.commentsCount > 0 && (
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '0.2rem' }}>
                      <MessageSquare size={12} />
                      <span>{item.commentsCount}</span>
                    </span>
                  )}
                  <ArrowUpRight size={15} style={{ color: 'var(--text-muted)' }} />
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Main Tab 2: Live OpenRouter Hub */}
      {activeFeedTab === 'openrouter' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Real-time live model catalog queried directly from OpenRouter API with live pricing and context lengths.
          </p>
          <div className="models-grid">
            {openRouterModels.slice(0, 30).map((orm) => {
              const promptCost = (parseFloat(orm.pricing.prompt || '0') * 1000000).toFixed(2);
              const compCost = (parseFloat(orm.pricing.completion || '0') * 1000000).toFixed(2);
              const isFree = promptCost === '0.00' && compCost === '0.00';

              return (
                <div key={orm.id} className="model-card" style={{ padding: '1rem', gap: '0.75rem' }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between' }}>
                    <div>
                      <h4 style={{ fontSize: '0.95rem', fontWeight: 700 }}>{orm.name || orm.id}</h4>
                      <span className="mono" style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{orm.id}</span>
                    </div>
                    {isFree ? (
                      <span className="tag-badge new">100% FREE</span>
                    ) : (
                      <span className="tag-badge badge-pill">${promptCost} / ${compCost} /1M</span>
                    )}
                  </div>
                  <p style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', lineClamp: 2 }}>
                    {orm.description || 'Live API model accessible via OpenRouter.'}
                  </p>
                  <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', fontSize: '0.75rem', paddingTop: '0.5rem', borderTop: '1px solid var(--border-subtle)' }}>
                    <span style={{ color: 'var(--text-muted)' }}>
                      Context: <strong className="mono" style={{ color: 'var(--text-primary)' }}>{orm.context_length?.toLocaleString()} tok</strong>
                    </span>
                    <a
                      href={`https://openrouter.ai/${orm.id}`}
                      target="_blank"
                      rel="noreferrer"
                      className="action-btn-sm"
                    >
                      <span>Open in OpenRouter</span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Main Tab 3: Hugging Face Trending */}
      {activeFeedTab === 'huggingface' && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            Trending open-weight models and fine-tunes currently dominating the Hugging Face Hub.
          </p>
          <div className="models-grid">
            {hfTrending.map((hf) => (
              <div key={hf.id} className="model-card" style={{ padding: '1rem', gap: '0.5rem' }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <h4 className="mono" style={{ fontSize: '0.85rem', fontWeight: 700 }}>{hf.id}</h4>
                  <span className="tag-badge badge-pill">Trending</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginTop: '0.5rem', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                  <span>Downloads: <strong style={{ color: 'var(--text-primary)' }}>{hf.downloads?.toLocaleString() || 0}</strong></span>
                  <span>Likes: <strong style={{ color: 'var(--accent-amber)' }}>{hf.likes?.toLocaleString() || 0}</strong></span>
                  <a
                    href={`https://huggingface.co/${hf.id}`}
                    target="_blank"
                    rel="noreferrer"
                    className="action-btn-sm"
                  >
                    <span>View Model</span>
                    <ExternalLink size={12} />
                  </a>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
