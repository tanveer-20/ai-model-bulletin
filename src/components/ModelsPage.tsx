import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, Bookmark, ChevronDown, GitCompare, Search, X } from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';
import {
  CATEGORY_LABELS,
  DEFAULT_FILTER,
  applyFilter,
  categoryFacets,
  creatorFacets,
  type CategoryFacet,
  type RadarFilter,
} from '../domain/catalog/filter';
import { ORDERS, nextOrder, orderReleases, type Order, type OrderKey } from '../domain/catalog/order';
import {
  ago,
  contextLabel,
  daysSince,
  dollars,
  isFresh,
  priceOf,
  releaseDay,
  shortDate,
  type Price,
} from '../domain/catalog/present';
import { catalogueStatus } from '../domain/catalog/status';
import { bestScore, headline, rangeText, sourceText } from '../domain/scores/present';
import { prefersCalm } from '../services/motion';
import { LabMark, ModelLogo } from './BrandMark';
import { Glass } from './Glass';
import { ReleaseYear } from './ReleaseYear';
import { Segments } from './Segments';
import './ModelsPage.css';

interface ModelsPageProps {
  allModels: ModelEntry[];
  userData: UserPersonalData;
  isSyncing: boolean;
  lastSyncTime: string;
  onOpenModel: (id: string) => void;
  onRunSync: () => void;
  onToggleBookmark: (id: string) => void;
  comparingIds?: string[];
  onToggleCompare?: (id: string) => void;
}

const SHELF_SIZE = 10;

const DIRECTION_LABELS = {
  date: { asc: 'oldest first', desc: 'newest first' },
  size: { asc: 'lowest first', desc: 'highest first' },
};

/** Judgements only the curated entries carry, so a filter by them would hide most of what fits. */
const CURATED_ONLY = new Set<CategoryFacet>(['frontier', 'reasoning', 'coding']);

/** The lab filter's words, so a category reads as what the list will show. */
const FACET_LABELS: Record<CategoryFacet, string> = {
  ...CATEGORY_LABELS,
  new: 'Last 30 days',
  measured: 'With a score',
  free: 'Free to use',
};

function heroLine(model: ModelEntry, now: Date): string {
  const day = releaseDay(model);
  const price = priceOf(model);
  const context = contextLabel(model);
  const cost =
    price.kind === 'free'
      ? 'Free to use'
      : price.kind === 'none'
        ? 'No price published'
        : `${dollars(price.input)} in and ${dollars(price.output)} out per million tokens`;
  return `The newest release, from ${model.creator}${day ? `, ${ago(daysSince(day, now))}` : ''}. ${cost}${
    context ? `, with a ${context} context window` : ''
  }.`;
}

const PriceText: React.FC<{ price: Price }> = ({ price }) =>
  price.kind === 'none' ? (
    <span className="none">No price</span>
  ) : price.kind === 'free' ? (
    'Free'
  ) : (
    `${dollars(price.input)} / ${dollars(price.output)}`
  );

/** The lowest and highest ends of every index range in the catalogue: the track each release's range sits on. */
function indexSpan(models: ModelEntry[]): [number, number] {
  const lines = models.flatMap((model) => bestScore(model, 'index') ?? []);
  return [
    Math.min(...lines.map((line) => line.low ?? line.value)),
    Math.max(...lines.map((line) => line.high ?? line.value)),
  ];
}

/** The list's score: the index where there is one, else another benchmark under its own name. */
const ScoreText: React.FC<{ model: ModelEntry; span: [number, number]; now: Date }> = ({ model, span, now }) => {
  const score = headline(model);
  if (!score) return <span className="none">No score</span>;
  const { group, line } = score;
  const range = rangeText(line, group.isPercent);
  const share = (value: number) => ((value - span[0]) / (span[1] - span[0])) * 100;
  return (
    <span className="score" title={sourceText(group, line, now)}>
      <b>{line.text}</b>
      <small>{group.id === 'index' ? range : group.name}</small>
      {group.id === 'index' && line.low !== undefined && line.high !== undefined && (
        <span className="bar" aria-hidden="true">
          <i style={{ '--from': share(line.low), '--v': share(line.high) - share(line.low) } as React.CSSProperties} />
        </span>
      )}
    </span>
  );
};

/** Rows slide to their new place when the order or the filter changes. */
function useSlide(list: React.RefObject<HTMLUListElement | null>, order: string) {
  const tops = useRef(new Map<string, number>());
  const previous = useRef(order);

  useLayoutEffect(() => {
    const rows = [...(list.current?.children ?? [])] as HTMLElement[];
    const before = tops.current;
    tops.current = new Map(rows.map((row) => [row.dataset.releaseId ?? '', row.offsetTop]));
    if (previous.current === order) return;
    previous.current = order;
    if (prefersCalm()) return;

    const reach = window.innerHeight;
    for (const row of rows) {
      const top = row.getBoundingClientRect().top;
      if (top > reach || top < -90) continue;
      const from = before.get(row.dataset.releaseId ?? '');
      row.getAnimations().forEach((animation) => animation.cancel());
      if (from === undefined) {
        row.animate([{ opacity: 0 }, { opacity: 1 }], 200);
        continue;
      }
      const distance = Math.max(-reach, Math.min(reach, from - row.offsetTop));
      if (distance) {
        row.animate([{ transform: `translateY(${distance}px)` }, { transform: 'none' }], {
          duration: 300,
          easing: 'cubic-bezier(.22, 1, .36, 1)',
        });
      }
    }
  });
}

export const ModelsPage: React.FC<ModelsPageProps> = ({
  allModels,
  userData,
  isSyncing,
  lastSyncTime,
  onOpenModel,
  onRunSync,
  onToggleBookmark,
  comparingIds = [],
  onToggleCompare,
}) => {
  const [filter, setFilter] = useState<RadarFilter>(DEFAULT_FILTER);
  const [order, setOrder] = useState<Order>({ key: 'date', direction: 'desc' });
  const [isSearching, setIsSearching] = useState(false);
  const [now] = useState(() => new Date());
  const list = useRef<HTMLUListElement>(null);
  const section = useRef<HTMLElement>(null);
  const search = useRef<HTMLInputElement>(null);
  const shelf = useRef<HTMLUListElement>(null);

  const context = useMemo(() => ({ savedIds: userData.bookmarks, now }), [userData.bookmarks, now]);
  const newest = useMemo(() => orderReleases(allModels, { key: 'date', direction: 'desc' }), [allModels]);
  const releases = useMemo(
    () => orderReleases(applyFilter(allModels, filter, context), order),
    [allModels, filter, context, order]
  );
  const labs = useMemo(() => creatorFacets(allModels), [allModels]);
  const facets = useMemo(
    () =>
      categoryFacets(allModels, context).filter(
        ({ category, count }) => !CURATED_ONLY.has(category) && (count > 0 || category === 'saved')
      ),
    [allModels, context]
  );
  const status = catalogueStatus(allModels, lastSyncTime);
  const span = useMemo(() => indexSpan(allModels), [allModels]);

  useSlide(list, `${order.key} ${order.direction} ${releases.map((model) => model.id).join()}`);

  // A control that changes something off screen brings it into view.
  const reveal = () => {
    const top = section.current?.getBoundingClientRect().top ?? 0;
    if (top < window.innerHeight * 0.45 && top > -window.innerHeight) return;
    const clearance = window.matchMedia('(max-width: 760px)').matches ? 0 : 40;
    window.scrollTo({ top: window.scrollY + top - clearance, behavior: prefersCalm() ? 'auto' : 'smooth' });
  };

  const narrow = (change: Partial<RadarFilter>) => setFilter((current) => ({ ...current, ...change }));

  const sortBy = (key: OrderKey, how: 'press' | 'drag') => {
    if (how === 'drag' && key === order.key) return;
    setOrder(nextOrder(order, key));
    reveal();
  };

  const openSearch = () => {
    setIsSearching(true);
    requestAnimationFrame(() => search.current?.focus());
  };
  const closeSearch = () => {
    narrow({ query: '' });
    setIsSearching(false);
  };

  // "/" goes to search, as it does everywhere else on the web.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      const typing = event.target instanceof HTMLElement && event.target.closest('input, textarea, select');
      if (event.key !== '/' || typing || document.querySelector('dialog[open]')) return;
      event.preventDefault();
      openSearch();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const [latest] = newest;

  // Scroll snapping holds on to the old first card when a newer one arrives.
  useLayoutEffect(() => {
    if (shelf.current) shelf.current.scrollLeft = 0;
  }, [latest?.id]);

  const isWhole = releases.length === allModels.length;
  const have = (test: (model: ModelEntry) => boolean) => `${releases.filter(test).length} of ${releases.length}`;
  const hasIndex = (model: ModelEntry) => bestScore(model, 'index') !== undefined;

  const heading = (key: OrderKey, label: string, note?: string) => (
    <span className={`c-${key} ${key === 'score' ? '' : 'num'}`}>
      <b>{label}</b>
      {note}
    </span>
  );

  return (
    <div className="releases">
      {latest && (
        <header className="hero" data-release-hero={latest.id}>
          <div className="hero-in">
            <ModelLogo model={latest} className="hero-logo" />
            <div className="hero-text">
              <h1>{latest.name}</h1>
              <p>{heroLine(latest, now)}</p>
              <button type="button" className="btn btn-main hero-go" onClick={() => onOpenModel(latest.id)}>
                See details
              </button>
            </div>
          </div>
        </header>
      )}

      <section aria-labelledby="shelf-title">
        <h2 id="shelf-title">Just before it</h2>
        <ul ref={shelf} className="shelf">
          {newest.slice(1, SHELF_SIZE + 1).map((model) => {
            const day = releaseDay(model);
            return (
              <li key={model.id}>
                <button type="button" className="card" onClick={() => onOpenModel(model.id)}>
                  <ModelLogo model={model} />
                  <b>{model.name}</b>
                  <span>
                    {model.creator}
                    {day && `, ${shortDate(day, now)}`}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
      </section>

      {/* It floats, so it stands before the list it controls, not after it. */}
      <div className={`tools ${isSearching ? 'is-searching' : ''}`} role="toolbar" aria-label="Sort and search">
        <Segments
          className="sort"
          label="Sort releases by"
          value={order.key}
          onSelect={sortBy}
          segments={ORDERS.map(({ key, label }) => ({
            id: key,
            content: (
              <>
                {label}
                {order.key === key && (
                  <ArrowDown
                    className="sort-arrow"
                    data-up={order.direction === 'asc' || undefined}
                    aria-label={DIRECTION_LABELS[order.key === 'date' ? 'date' : 'size'][order.direction]}
                  />
                )}
              </>
            ),
          }))}
        />
        <Glass className="find" role="search">
          <button type="button" className="find-go" onClick={openSearch} aria-label="Search">
            <Search aria-hidden="true" />
          </button>
          <input
            ref={search}
            type="search"
            placeholder="Models or labs"
            aria-label="Search the catalogue"
            autoComplete="off"
            spellCheck={false}
            value={filter.query}
            onChange={(event) => {
              narrow({ query: event.target.value });
              reveal();
            }}
            onKeyDown={(event) => {
              if (event.key !== 'Escape') return;
              closeSearch();
              event.currentTarget.blur();
            }}
          />
          {(filter.query || isSearching) && (
            <button type="button" className="find-clear" onClick={closeSearch} aria-label="Clear the search">
              <X aria-hidden="true" />
            </button>
          )}
        </Glass>
      </div>

      <section ref={section} aria-labelledby="all-title">
        <h2 id="all-title">All releases</h2>
        <p className="count" aria-live="polite">
          {isWhole
            ? `${allModels.length} releases from ${labs.length} labs.`
            : `${releases.length} of ${allModels.length} releases.`}{' '}
          <span className="catalogue-state">{status.label}.</span>{' '}
          <button type="button" className="link-btn" onClick={onRunSync} disabled={isSyncing}>
            {isSyncing ? 'Checking for new ones' : 'Check for new ones'}
          </button>
        </p>

        <div className="filters">
          <label className="select">
            <span className="vh">Show</span>
            <select
              value={filter.category}
              onChange={(event) => narrow({ category: event.target.value as CategoryFacet })}
              aria-label="Show"
            >
              {facets.map(({ category, count }) => (
                <option key={category} value={category}>
                  {FACET_LABELS[category]} ({count})
                </option>
              ))}
            </select>
            <ChevronDown aria-hidden="true" />
          </label>
          <div className="pills" role="group" aria-label="Filter by lab">
            <button
              type="button"
              className="pill"
              aria-pressed={filter.creator === 'all'}
              onClick={() => narrow({ creator: 'all' })}
            >
              All labs
            </button>
            {labs.map(({ creator, count }) => (
              <button
                key={creator}
                type="button"
                className="pill"
                aria-pressed={filter.creator === creator}
                onClick={() => narrow({ creator: filter.creator === creator ? 'all' : creator })}
              >
                <LabMark lab={creator} />
                {creator} <span className="n">{count}</span>
              </button>
            ))}
          </div>
        </div>

        {releases.length > 0 ? (
          <>
            <div className="cols" data-order={order.key} aria-hidden="true">
              <span />
              {heading('date', 'Released')}
              {heading(
                'price',
                'In / out price',
                have((model) => priceOf(model).kind !== 'none')
              )}
              {heading(
                'context',
                'Context',
                have((model) => contextLabel(model) !== null)
              )}
              {heading('score', 'Capabilities Index', have(hasIndex))}
              <span />
            </div>
            <ul ref={list} className="rows" data-order={order.key}>
              {releases.map((model) => {
                const day = releaseDay(model);
                const isSaved = userData.bookmarks.includes(model.id);
                const isComparing = comparingIds.includes(model.id);
                return (
                  <li key={model.id} className="row" data-release-id={model.id}>
                    <ModelLogo model={model} />
                    <div className="who">
                      <button type="button" className="row-open" onClick={() => onOpenModel(model.id)}>
                        {model.name}
                      </button>
                      {isFresh(model, now) && <span className="new">New</span>}
                      <span className="by">{model.creator}</span>
                    </div>
                    <span className="cell c-date num">
                      <span className="vh">Released </span>
                      {day ? shortDate(day, now) : <span className="none">Unknown</span>}
                    </span>
                    <span className="cell c-price num">
                      <span className="vh">Price </span>
                      <PriceText price={priceOf(model)} />
                    </span>
                    <span className="cell c-context num">
                      <span className="vh">Context </span>
                      {contextLabel(model) ?? <span className="none">Unknown</span>}
                    </span>
                    <span className="cell c-score">
                      <ScoreText model={model} span={span} now={now} />
                    </span>
                    <span className="row-actions">
                      {onToggleCompare && (
                        <button
                          type="button"
                          className="icon-btn"
                          aria-pressed={isComparing}
                          aria-label={`Compare ${model.name}`}
                          title={isComparing ? 'Remove from comparison' : 'Add to comparison'}
                          onClick={() => onToggleCompare(model.id)}
                        >
                          <GitCompare aria-hidden="true" />
                        </button>
                      )}
                      <button
                        type="button"
                        className="icon-btn"
                        aria-pressed={isSaved}
                        aria-label={`Save ${model.name}`}
                        title={isSaved ? 'Remove from saved' : 'Save'}
                        onClick={() => onToggleBookmark(model.id)}
                      >
                        <Bookmark className="fills" aria-hidden="true" />
                      </button>
                    </span>
                  </li>
                );
              })}
            </ul>
          </>
        ) : (
          <div className="empty">
            <h3>{filter.category === 'saved' && !filter.query ? 'Nothing saved yet' : 'No releases match'}</h3>
            <p>
              {filter.category === 'saved' && !filter.query
                ? 'Press the bookmark on any release to keep it here.'
                : filter.query
                  ? `Nothing in the catalogue matches “${filter.query.trim()}” with these filters.`
                  : 'No release fits all of these filters at once.'}
            </p>
            <button
              type="button"
              className="btn"
              onClick={() => {
                setFilter(DEFAULT_FILTER);
                setIsSearching(false);
              }}
            >
              Show all releases
            </button>
          </div>
        )}
      </section>

      <ReleaseYear models={newest} now={now} />

      <footer>
        Prices are US dollars per million tokens, input then output. The Capabilities Index is Epoch AI’s overall score,
        shown with the range it is likely to fall in. Two releases whose ranges overlap are too close to call. Scores
        come from <a href="https://epoch.ai/benchmarks">Epoch AI</a> and{' '}
        <a href="https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset">LMArena</a>, matched to releases here
        and rounded, under <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a>. Logos belong to their
        owners.
      </footer>
    </div>
  );
};
