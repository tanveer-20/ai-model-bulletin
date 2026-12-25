import { useState, useEffect, useRef, useCallback } from 'react';
import { Bookmark, Check, ChevronDown, Loader, Share2, ThumbsUp } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { loadCurriculum } from '../domain/feed/curriculum';
import { generateEnterpriseArticle, type EnterpriseSource } from '../services/articleGenerator';
import { describeProvenance, type FeedPost } from '../domain/feed/provenance';
import {
  REMOTE_POSTS_TIMEOUT_MS,
  emptyFeedMessage,
  mergePublishedPosts,
  rekeyMarks,
  rowToPost,
  withTimeout,
  type KnowledgePostRow,
} from '../domain/feed/pool';
import { prefersCalm } from '../services/motion';
import { keepFocus } from '../services/focus';
import './KnowledgeFeed.css';

interface KnowledgeFeedProps {
  isAdmin?: boolean;
}

// Fisher-Yates shuffle
function shuffle<T>(arr: T[]): T[] {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

const BATCH_SIZE = 5;

const CATEGORIES = ['ML', 'NLP', 'Agentic', 'RAG', 'FastAPI', 'MCP', 'Fine-Tuning'];

const SOURCES: [EnterpriseSource, string][] = [
  ['Auto', 'Best match'],
  ['Anthropic', 'Anthropic Research'],
  ['Google', 'Google DeepMind and Cloud'],
  ['OpenAI', 'OpenAI documentation'],
  ['IBM', 'IBM Cloud Learn Hub'],
  ['AWS', 'AWS Architecture'],
  ['Microsoft', 'Microsoft Azure AI'],
  ['NVIDIA', 'NVIDIA Accelerated AI'],
];

export const KnowledgeFeed: React.FC<KnowledgeFeedProps> = ({ isAdmin = false }) => {
  // The pool is fetched when the Feed is opened, not with the first paint.
  const [dbPosts, setDbPosts] = useState<FeedPost[]>([]);
  const [shuffled, setShuffled] = useState<FeedPost[]>([]);
  const [isLoadingPool, setIsLoadingPool] = useState(true);
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [isLoading, setIsLoading] = useState(false);
  const [likedPosts, setLikedPosts] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('kf_liked');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [savedPosts, setSavedPosts] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('kf_saved');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch {
      return new Set();
    }
  });
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [openPosts, setOpenPosts] = useState<Set<string>>(() => new Set());
  const [shared, setShared] = useState<{ id: string; ok: boolean } | null>(null);

  // Admin Topic Generator State
  const [adminTopic, setAdminTopic] = useState('');
  const [adminSource, setAdminSource] = useState<EnterpriseSource>('Auto');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const shareTimerRef = useRef<number | null>(null);

  // Fetch from Supabase and merge with the full curriculum pool
  const fetchPosts = useCallback(async () => {
    // The pool is fetched on demand; it is the largest thing the application
    // ships and a reader who never opens the Feed should not pay for it.
    // It goes on screen as soon as it is here: the server is not waited on.
    const pool = Array.from(new Map((await loadCurriculum()).map((p) => [p.title, p] as const)).values());
    setDbPosts(pool);
    setShuffled(shuffle(pool));
    setIsLoadingPool(false);

    const { data, error } = await withTimeout(
      supabase
        .from('knowledge_posts')
        .select('*')
        .order('created_at', { ascending: false })
        .then((result) => ({ data: result.data as unknown[] | null, error: result.error?.message ?? null })),
      REMOTE_POSTS_TIMEOUT_MS,
      { data: null, error: 'Timed out waiting for published posts' }
    );
    if (error || !data) {
      if (error) console.warn('Published posts unavailable; showing the curriculum only:', error);
      return;
    }
    const published = (data as KnowledgePostRow[]).map(rowToPost).filter((p): p is FeedPost => p !== null);
    if (published.length === 0) return;
    setDbPosts((current) => mergePublishedPosts(current, published));
    setShuffled((current) => mergePublishedPosts(current, published));
    setSavedPosts((marks) => rekeyMarks(marks, pool, published));
    setLikedPosts((marks) => rekeyMarks(marks, pool, published));
  }, []);

  useEffect(() => {
    fetchPosts();
  }, [fetchPosts]);

  // Persist likes and saves
  useEffect(() => {
    localStorage.setItem('kf_liked', JSON.stringify([...likedPosts]));
  }, [likedPosts]);
  useEffect(() => {
    localStorage.setItem('kf_saved', JSON.stringify([...savedPosts]));
  }, [savedPosts]);

  // Filter by category or saved
  const filtered =
    activeTag === 'saved'
      ? shuffled.filter((p) => savedPosts.has(p.id))
      : activeTag
        ? shuffled.filter((p) => p.tags.includes(activeTag))
        : shuffled;

  // When we run out of the current shuffled set, stop.
  //
  // This used to reshuffle the whole pool and append it again with new ids,
  // so the same articles came round a second time as though they were new —
  // and the list grew for as long as the reader kept scrolling. The feed
  // says how many articles there are; it should also end.
  const allPosts = filtered;

  const hasReachedTheEnd = allPosts.length > 0 && visibleCount >= allPosts.length;

  const loadMore = useCallback(() => {
    if (isLoading || dbPosts.length === 0 || hasReachedTheEnd) return;
    setIsLoading(true);

    // A short delay so the arrival of the next batch is visible rather than
    // instantaneous.
    setTimeout(() => {
      setVisibleCount((prev) => Math.min(prev + BATCH_SIZE, allPosts.length));
      setIsLoading(false);
    }, 300);
  }, [isLoading, allPosts.length, dbPosts.length, hasReachedTheEnd]);

  // Intersection Observer for infinite scroll
  useEffect(() => {
    const sentinel = sentinelRef.current;
    if (!sentinel) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting) {
          loadMore();
        }
      },
      { threshold: 0.1, rootMargin: '200px' }
    );

    observer.observe(sentinel);
    return () => observer.disconnect();
  }, [loadMore]);

  /** Show another topic, from its first article. */
  const chooseTag = (tag: string | null) => {
    setActiveTag(tag);
    setVisibleCount(BATCH_SIZE);
  };

  const handleAdminPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminTopic.trim() || isPublishing) return;

    setIsPublishing(true);
    setPublishStatus(null);

    try {
      const newArticle = generateEnterpriseArticle(adminTopic.trim(), adminSource);

      // Save to Supabase for global persistence
      const { error } = await supabase.from('knowledge_posts').insert([
        {
          id: newArticle.id,
          author: newArticle.author,
          author_role: newArticle.authorRole,
          avatar_color: newArticle.avatarColor,
          title: newArticle.title,
          summary: newArticle.summary,
          paragraphs: newArticle.paragraphs,
          bullets: newArticle.bullets,
          pro_tip: newArticle.proTip,
          code_snippet: newArticle.codeSnippet,
          tags: newArticle.tags,
          read_time: newArticle.readTime,
        },
      ]);

      if (error) {
        // The database refuses anything that is not an administrator, so a
        // failure here is a permission problem, not a glitch.
        setPublishStatus(`Not published: ${error.message}`);
        return;
      }

      // Instantly prepend to active feed
      setDbPosts((prev) => [newArticle, ...prev.filter((p) => p.title !== newArticle.title)]);
      setShuffled((prev) => [newArticle, ...prev.filter((p) => p.title !== newArticle.title)]);
      chooseTag(null);
      setPublishStatus(`Published “${newArticle.title}”.`);
      setAdminTopic('');

      setTimeout(() => {
        setPublishStatus(null);
      }, 6000);
    } catch (err) {
      console.error('Error generating article:', err);
      setPublishStatus('Not published: the article could not be written.');
    } finally {
      setIsPublishing(false);
    }
  };

  const toggle = (set: React.Dispatch<React.SetStateAction<Set<string>>>, id: string) =>
    set((previous) => {
      const next = new Set(previous);
      if (!next.delete(id)) next.add(id);
      return next;
    });

  /** Copy a link to the article, and say on the button how that went. */
  const handleShare = async (post: FeedPost) => {
    const text = `${post.title}: ${window.location.origin}${window.location.pathname}#/feed`;
    if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);

    let ok = true;
    try {
      if (navigator.clipboard?.writeText) await navigator.clipboard.writeText(text);
      else window.prompt('Copy this link', text);
    } catch {
      ok = false;
    }
    setShared({ id: post.id, ok });
    shareTimerRef.current = window.setTimeout(() => setShared(null), 2500);
  };

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) window.clearTimeout(shareTimerRef.current);
    };
  }, []);

  const visible = allPosts.slice(0, visibleCount);
  const empty = emptyFeedMessage(activeTag);

  return (
    <div className="page feed-page">
      <header className="page-head">
        <div>
          <h1>Feed</h1>
          <p>
            {isLoadingPool
              ? 'Loading articles.'
              : `${dbPosts.length} short articles on how AI models are built and used.`}
          </p>
        </div>
      </header>

      {isAdmin && (
        <form onSubmit={handleAdminPublish} className="feed-publisher" aria-labelledby="publisher-title">
          <h2 id="publisher-title">Publish an article</h2>
          <label className="field">
            <span>Topic</span>
            <input
              type="text"
              className="input"
              placeholder="Speculative decoding"
              value={adminTopic}
              onChange={(event) => setAdminTopic(event.target.value)}
            />
          </label>
          <div className="field">
            <span id="publisher-source">Based on</span>
            <div className="select select-block">
              <select
                aria-labelledby="publisher-source"
                value={adminSource}
                onChange={(event) => setAdminSource(event.target.value as EnterpriseSource)}
              >
                {SOURCES.map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
              <ChevronDown aria-hidden="true" />
            </div>
          </div>
          <button type="submit" className="btn btn-main" disabled={isPublishing || !adminTopic.trim()}>
            {isPublishing && <Loader className="spin" aria-hidden="true" />}
            {isPublishing ? 'Publishing' : 'Generate and publish'}
          </button>
          <p
            role="status"
            className="feed-publish-status"
            data-failed={publishStatus?.startsWith('Not published') || undefined}
          >
            {publishStatus}
          </p>
        </form>
      )}

      <div className="pills" role="group" aria-label="Filter by topic">
        <button type="button" className="pill" aria-pressed={!activeTag} onClick={() => chooseTag(null)}>
          All topics
        </button>
        <button
          type="button"
          className="pill"
          aria-pressed={activeTag === 'saved'}
          onClick={() => chooseTag(activeTag === 'saved' ? null : 'saved')}
        >
          Saved <span className="n">{shuffled.filter((post) => savedPosts.has(post.id)).length}</span>
        </button>
        {CATEGORIES.map((tag) => (
          <button
            key={tag}
            type="button"
            className="pill"
            aria-pressed={activeTag === tag}
            onClick={() => chooseTag(activeTag === tag ? null : tag)}
          >
            {tag}
          </button>
        ))}
      </div>

      <div className="feed-list">
        {visible.map((post) => {
          const provenance = describeProvenance(post);
          const isOpen = openPosts.has(post.id);
          const isSaved = savedPosts.has(post.id);
          const share = shared?.id === post.id ? shared : null;

          return (
            <article key={post.id} aria-labelledby={`post-${post.id}`}>
              <div className="feed-article-body">
                <h2 id={`post-${post.id}`}>{post.title}</h2>
                <p className="feed-summary">{post.summary}</p>
                {isOpen && (
                  <div className="feed-full" id={`body-${post.id}`}>
                    {post.paragraphs.map((paragraph, index) => (
                      <p key={index}>{paragraph}</p>
                    ))}
                    {post.bullets && post.bullets.length > 0 && (
                      <ul>
                        {post.bullets.map((bullet, index) => (
                          <li key={index}>
                            <strong>{bullet.label}:</strong> {bullet.text}
                          </li>
                        ))}
                      </ul>
                    )}
                    {post.codeSnippet && (
                      // A block that scrolls sideways has to be reachable with the keyboard.
                      <pre tabIndex={0} role="group" aria-label="Code sample, scrollable">
                        <code>{post.codeSnippet}</code>
                      </pre>
                    )}
                    {post.proTip && (
                      <p className="feed-tip">
                        <strong>Tip:</strong> {post.proTip}
                      </p>
                    )}
                  </div>
                )}
              </div>
              <p className="feed-byline">
                <span>{provenance.byline}</span>
                <span title="Written with AI assistance">AI-generated</span>
                {provenance.subject && <span>About {provenance.subject}</span>}
                <span>{post.readTime}</span>
              </p>
              <div className="feed-actions">
                <button
                  type="button"
                  className="btn"
                  aria-expanded={isOpen}
                  aria-controls={isOpen ? `body-${post.id}` : undefined}
                  onClick={() => toggle(setOpenPosts, post.id)}
                >
                  {isOpen ? 'Show less' : 'Read article'}
                </button>
                <button
                  type="button"
                  className="feed-action"
                  aria-pressed={likedPosts.has(post.id)}
                  onClick={() => toggle(setLikedPosts, post.id)}
                >
                  <ThumbsUp className="fills" aria-hidden="true" />
                  Useful
                </button>
                <button
                  type="button"
                  className="feed-action feed-save"
                  aria-pressed={isSaved}
                  onClick={(event) => {
                    keepFocus(event.currentTarget, '.feed-save');
                    toggle(setSavedPosts, post.id);
                  }}
                >
                  <Bookmark className="fills" aria-hidden="true" />
                  Save
                </button>
                <button type="button" className="feed-action" onClick={() => handleShare(post)}>
                  {share?.ok ? <Check aria-hidden="true" /> : <Share2 aria-hidden="true" />}
                  {share ? (share.ok ? 'Copied' : 'Could not copy') : 'Share'}
                </button>
              </div>
            </article>
          );
        })}

        {isLoadingPool && [0, 1, 2].map((index) => <div key={index} className="feed-skeleton" aria-hidden="true" />)}
      </div>

      {allPosts.length === 0 && !isLoadingPool && (
        <div className="empty">
          <h2>{empty.title}</h2>
          <p>{activeTag === 'saved' ? 'Press Save under any article to keep it here.' : empty.body}</p>
          {activeTag && (
            <button type="button" className="btn" onClick={() => chooseTag(null)}>
              Show all topics
            </button>
          )}
        </div>
      )}

      {allPosts.length > 0 && !hasReachedTheEnd && <div ref={sentinelRef} className="feed-sentinel" />}
      {isLoading && (
        <p className="feed-end">
          <Loader className="spin" aria-label="Loading more articles" />
        </p>
      )}
      {hasReachedTheEnd && (
        <p className="feed-end">
          {allPosts.length === 1 ? 'That is the only article.' : `That is all ${allPosts.length} articles.`}{' '}
          <button
            type="button"
            className="link-btn"
            onClick={() => window.scrollTo({ top: 0, behavior: prefersCalm() ? 'auto' : 'smooth' })}
          >
            Back to top
          </button>
        </p>
      )}
      <span className="vh" role="status">
        {shared && (shared.ok ? 'Link copied' : 'The link could not be copied')}
      </span>
    </div>
  );
};
