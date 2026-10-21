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
    <div className="animate-fade-in u-flex u-column u-gap-5" >
      {/* Feed Sub-Header */}
      <div className="u-flex u-items-center u-between u-wrap u-gap-4 u-radius-lg u-border" style={{ background: 'var(--bg-secondary)', padding: '0.85rem 1.25rem' }}>
        <div className="u-flex u-items-center u-gap-2">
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

        <div className="u-flex u-items-center u-gap-2">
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
        <div className="u-flex u-column u-gap-4">
          {activeFreshness === 'sample' && (
            <div className="u-flex u-items-center u-gap-2 u-radius-md u-primary u-semibold" style={{ padding: '0.6rem 0.85rem', background: 'var(--accent-amber-subtle)', border: '1px solid rgba(245, 158, 11, 0.25)', fontSize: '0.78rem' }}>
              <AlertTriangle size={14} className="u-amber u-shrink-0" />
              <span>Sample stories — the live feed could not be reached, so these are illustrative rather than current.</span>
            </div>
          )}
          <div className="u-flex u-wrap" style={{ gap: '0.4rem' }}>
            {['all', 'Model Drop', 'Open Source', 'Benchmark', 'Research', 'Ecosystem'].map((tag) => (
              <button
                key={tag}
                className={`pill-btn ${filterTag === tag ? 'active' : ''} u-text-xs`}
                 style={{ padding: '0.25rem 0.6rem' }}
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
                  <div className="u-flex u-items-center u-gap-2">
                    <span className="news-tag">{item.tag}</span>
                    <span className="u-text-xs u-muted">{item.source} • {item.timeAgo}</span>
                  </div>
                  <h4 className="news-title">{item.title}</h4>
                </div>

                <div className="u-flex u-items-center" style={{ gap: '0.85rem' }}>
                  {item.points !== undefined && item.points > 0 && (
                    <span className="u-text-xs u-amber u-flex u-items-center" style={{ gap: '0.2rem' }}>
                      <Flame size={12} />
                      <strong>{item.points}</strong>
                    </span>
                  )}
                  {item.commentsCount !== undefined && item.commentsCount > 0 && (
                    <span className="u-text-xs u-muted u-flex u-items-center" style={{ gap: '0.2rem' }}>
                      <MessageSquare size={12} />
                      <span>{item.commentsCount}</span>
                    </span>
                  )}
                  <ArrowUpRight size={15} className="u-muted" />
                </div>
              </a>
            ))}
          </div>
        </div>
      )}

      {/* Main Tab 2: Live OpenRouter Hub */}
      {activeFeedTab === 'openrouter' && (
        <div className="u-flex u-column u-gap-3">
          <p className="u-text-sm u-muted">
            Real-time live model catalog queried directly from OpenRouter API with live pricing and context lengths.
          </p>
          <div className="models-grid">
            {openRouterModels.slice(0, 30).map((orm) => {
              const promptCost = (parseFloat(orm.pricing.prompt || '0') * 1000000).toFixed(2);
              const compCost = (parseFloat(orm.pricing.completion || '0') * 1000000).toFixed(2);
              const isFree = promptCost === '0.00' && compCost === '0.00';

              return (
                <div key={orm.id} className="model-card u-p-4 u-gap-3" >
                  <div className="u-flex u-items-start u-between">
                    <div>
                      <h4 className="u-text-l u-bold">{orm.name || orm.id}</h4>
                      <span className="mono u-text-xs u-muted" >{orm.id}</span>
                    </div>
                    {isFree ? (
                      <span className="tag-badge new">100% FREE</span>
                    ) : (
                      <span className="tag-badge badge-pill">${promptCost} / ${compCost} /1M</span>
                    )}
                  </div>
                  <p className="u-secondary" style={{ fontSize: '0.78rem', lineClamp: 2 }}>
                    {orm.description || 'Live API model accessible via OpenRouter.'}
                  </p>
                  <div className="u-flex u-items-center u-between u-text-xs u-pt-2" style={{ borderTop: '1px solid var(--border-subtle)' }}>
                    <span className="u-muted">
                      Context: <strong className="mono u-primary" >{orm.context_length?.toLocaleString()} tok</strong>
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
        <div className="u-flex u-column u-gap-3">
          <p className="u-text-sm u-muted">
            Trending open-weight models and fine-tunes currently dominating the Hugging Face Hub.
          </p>
          <div className="models-grid">
            {hfTrending.map((hf) => (
              <div key={hf.id} className="model-card u-p-4 u-gap-2" >
                <div className="u-flex u-items-center u-between">
                  <h4 className="mono u-text-s u-bold" >{hf.id}</h4>
                  <span className="tag-badge badge-pill">Trending</span>
                </div>
                <div className="u-flex u-items-center u-between u-mt-2 u-text-xs u-muted">
                  <span>Downloads: <strong className="u-primary">{hf.downloads?.toLocaleString() || 0}</strong></span>
                  <span>Likes: <strong className="u-amber">{hf.likes?.toLocaleString() || 0}</strong></span>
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
