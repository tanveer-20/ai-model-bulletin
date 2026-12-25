import { useEffect, useState, type ReactNode } from 'react';
import { ArrowUpRight, RefreshCw } from 'lucide-react';
import type { LiveNewsStory, OpenRouterLiveModel } from '../types/model';
import {
  fetchHuggingFaceTrending,
  fetchLiveAINews,
  fetchLiveOpenRouterModels,
  type LiveResult,
} from '../services/liveFeeds';
import {
  WIRE_PAGE_SIZE,
  describeSource,
  describeWindow,
  nextLimit,
  visibleSlice,
  type WireSource,
  type WireSourceState,
} from '../domain/feed/liveWire';
import { dollars } from '../domain/catalog/present';
import { formatContextWindow, normalizeTokenPrice } from '../utils/formatters';
import { ReleaseLogo } from './BrandMark';
import { keepFocus } from '../services/focus';
import './LiveWireFeed.css';

interface HubModel {
  id: string;
  downloads: number;
  likes: number;
}

type Reading<T> = LiveResult<T[]> | null;

const TABS: { id: WireSource; label: string }[] = [
  { id: 'news', label: 'Hacker News' },
  { id: 'openrouter', label: 'OpenRouter Hub' },
  { id: 'huggingface', label: 'Hugging Face' },
];

// A story's kind is guessed from its headline, and "Model Drop" is what is
// left when no guess fits. The filter says so.
const TOPICS: { tag: LiveNewsStory['tag'] | 'all'; label: string }[] = [
  { tag: 'all', label: 'All stories' },
  { tag: 'Model Drop', label: 'General' },
  { tag: 'Open Source', label: 'Open source' },
  { tag: 'Benchmark', label: 'Benchmarks' },
  { tag: 'Research', label: 'Research' },
  { tag: 'Ecosystem', label: 'APIs and tools' },
];

const stateOf = (reading: Reading<unknown>): WireSourceState => ({
  freshness: reading?.freshness ?? 'live',
  fetchedAt: reading ? new Date(reading.fetchedAt).getTime() : null,
  count: reading?.data.length ?? 0,
});

const namespaceOf = (id: string) => (id.includes('/') ? id.split('/')[0].replace(/^~/, '') : id);

function priceText({ id, pricing }: OpenRouterLiveModel): string | null {
  const input = Number.parseFloat(pricing?.prompt ?? '');
  const output = Number.parseFloat(pricing?.completion ?? '');
  // A router that picks the model for you reports a price of minus one.
  if (input < 0 || output < 0) return 'Price varies';
  if (input > 0 || output > 0)
    return `${dollars(normalizeTokenPrice(input))} / ${dollars(normalizeTokenPrice(output))}`;
  return id.endsWith(':free') ? 'Free' : null;
}

const Entry: React.FC<{ href: string; lab?: string; title: string; note: string; children?: ReactNode }> = ({
  href,
  lab,
  title,
  note,
  children,
}) => (
  <li>
    <a className="wire-entry news-item-card" href={href} target="_blank" rel="noreferrer">
      {lab && (
        <span className="wire-logo">
          <ReleaseLogo name={title} lab={lab} />
        </span>
      )}
      <span className="wire-what">
        <b className="news-title">{title}</b>
        <span className="sec">{note}</span>
      </span>
      {children && <span className="wire-figures">{children}</span>}
      <ArrowUpRight aria-hidden="true" />
    </a>
  </li>
);

export const LiveWireFeed: React.FC = () => {
  const [news, setNews] = useState<Reading<LiveNewsStory>>(null);
  const [router, setRouter] = useState<Reading<OpenRouterLiveModel>>(null);
  const [hub, setHub] = useState<Reading<HubModel>>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [tab, setTab] = useState<WireSource>('news');
  const [topic, setTopic] = useState<LiveNewsStory['tag'] | 'all'>('all');
  const [limit, setLimit] = useState(WIRE_PAGE_SIZE);

  // Each source goes on screen when it answers; a slow one holds up only itself.
  // A source that cannot be read resolves to a sample, so these never reject.
  const loadData = async () => {
    setIsLoading(true);
    await Promise.allSettled([
      fetchLiveAINews().then(setNews),
      fetchLiveOpenRouterModels().then((reading) => {
        setRouter(reading);
        // A fresh reading may hold fewer entries than the last one.
        setLimit(WIRE_PAGE_SIZE);
      }),
      fetchHuggingFaceTrending().then(setHub),
    ]);
    setIsLoading(false);
  };

  useEffect(() => {
    void loadData();
  }, []);

  const readings = { news, openrouter: router, huggingface: hub };
  const statuses = {
    news: describeSource('news', stateOf(news)),
    openrouter: describeSource('openrouter', stateOf(router)),
    huggingface: describeSource('huggingface', stateOf(hub)),
  };
  const reading = readings[tab];
  const status = statuses[tab];
  const sourceName = TABS.find(({ id }) => id === tab)!.label.replace(' Hub', '');

  const stories = (news?.data ?? []).filter((story) => topic === 'all' || story.tag === topic);
  const models = router?.data ?? [];
  const shown = visibleSlice(models, limit);

  const retry = (
    <button type="button" className="btn" onClick={isLoading ? undefined : loadData} aria-disabled={isLoading}>
      <RefreshCw className={isLoading ? 'spin' : undefined} aria-hidden="true" />
      {isLoading ? 'Trying' : 'Try again'}
    </button>
  );

  let entries: ReactNode;
  if (!reading) {
    entries = (
      <div className="wire-loading" aria-hidden="true">
        {[0, 1, 2, 3, 4].map((row) => (
          <i key={row} />
        ))}
      </div>
    );
  } else if (status.illustrative) {
    // The stand-in entries are never shown: they are not news.
    entries = (
      <div className="empty">
        <h2>{sourceName} could not be reached</h2>
        <p>There is nothing current to show from it. The connection may be blocked or the service may be down.</p>
        {retry}
      </div>
    );
  } else if (reading.data.length === 0) {
    entries = (
      <div className="empty">
        <h2>Nothing from {sourceName} right now</h2>
        <p>It answered, but with an empty list.</p>
        {retry}
      </div>
    );
  } else if (tab === 'news') {
    entries = (
      <>
        <div className="pills" role="group" aria-label="Filter stories">
          {TOPICS.map(({ tag, label }) => (
            <button key={tag} type="button" className="pill" aria-pressed={topic === tag} onClick={() => setTopic(tag)}>
              {label}
            </button>
          ))}
        </div>
        {stories.length > 0 ? (
          <ul className="wire-list">
            {stories.map((story) => (
              <Entry key={story.id} href={story.url} title={story.title} note={`${story.source}, ${story.timeAgo}`}>
                {Boolean(story.points) && <span>{story.points === 1 ? '1 point' : `${story.points} points`}</span>}
                {Boolean(story.commentsCount) && (
                  <span className="sec">
                    {story.commentsCount === 1 ? '1 comment' : `${story.commentsCount} comments`}
                  </span>
                )}
              </Entry>
            ))}
          </ul>
        ) : (
          <div className="empty">
            <h2>No stories of this kind</h2>
            <p>None of the latest stories fit this filter.</p>
            <button type="button" className="btn" onClick={() => setTopic('all')}>
              Show all stories
            </button>
          </div>
        )}
      </>
    );
  } else if (tab === 'openrouter') {
    const left = models.length - shown.length;
    entries = (
      <>
        <p className="sec">
          Every model OpenRouter serves. Prices are US dollars per million tokens, input then output.
        </p>
        <ul className="wire-list">
          {shown.map((model) => (
            <Entry
              key={model.id}
              href={`https://openrouter.ai/${model.id}`}
              lab={namespaceOf(model.id)}
              title={(model.name || model.id).replace(/^[^:]{1,48}:\s+/, '')}
              note={model.id}
            >
              <span>{priceText(model) ?? <span className="sec">No price</span>}</span>
              <span className="sec">
                {model.context_length > 0 ? `${formatContextWindow(model.context_length)} context` : 'Context unknown'}
              </span>
            </Entry>
          ))}
        </ul>
        <div className="wire-more">
          <span className="wire-window-count" role="status">
            {describeWindow(shown.length, models.length)}
          </span>
          {left > 0 && (
            <button
              type="button"
              className="btn wire-next"
              onClick={(event) => {
                keepFocus(event.currentTarget, '.wire-next');
                setLimit((now) => nextLimit(now, models.length));
              }}
            >
              Show {Math.min(WIRE_PAGE_SIZE, left)} more
            </button>
          )}
        </div>
      </>
    );
  } else {
    entries = (
      <>
        <p className="sec">The most downloaded models on the Hugging Face Hub.</p>
        <ul className="wire-list">
          {(hub?.data ?? []).map((model) => (
            <Entry
              key={model.id}
              href={`https://huggingface.co/${model.id}`}
              lab={namespaceOf(model.id)}
              title={model.id.slice(model.id.indexOf('/') + 1)}
              note={namespaceOf(model.id)}
            >
              <span>{(model.downloads ?? 0).toLocaleString('en-US')} downloads</span>
              <span className="sec">{(model.likes ?? 0).toLocaleString('en-US')} likes</span>
            </Entry>
          ))}
        </ul>
      </>
    );
  }

  return (
    <div className="page wire-page">
      <header className="page-head">
        <div>
          <h1>Live Wire</h1>
          <p>What is being posted, served and downloaded right now.</p>
        </div>
        <button type="button" className="btn" onClick={isLoading ? undefined : loadData} aria-disabled={isLoading}>
          <RefreshCw className={isLoading ? 'spin' : undefined} aria-hidden="true" />
          {isLoading ? 'Refreshing' : 'Refresh'}
        </button>
      </header>

      <div className="pills" role="group" aria-label="Source">
        {TABS.map(({ id, label }) => (
          <button key={id} type="button" className="pill" aria-pressed={tab === id} onClick={() => setTab(id)}>
            {label}
            <span className="n wire-status">{readings[id] ? statuses[id].label : 'Reading'}</span>
          </button>
        ))}
      </div>

      <p className="wire-source-note" role="status">
        {reading ? status.detail : `Reading ${sourceName}.`}
        {reading && status.readAt && !status.illustrative && <span className="wire-clock"> {status.readAt}.</span>}
      </p>

      {entries}
    </div>
  );
};
