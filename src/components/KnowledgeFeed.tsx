import { useState, useEffect, useRef, useCallback } from 'react';
import { BookOpen, ThumbsUp, Share2, ChevronUp, Loader, Bookmark, Sparkles, Shield, CheckCircle2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { loadCurriculum } from '../domain/feed/curriculum';
import { generateEnterpriseArticle, type EnterpriseSource } from '../services/articleGenerator';
import { describeProvenance, type FeedPost } from '../domain/feed/provenance';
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
    } catch { return new Set(); }
  });
  const [savedPosts, setSavedPosts] = useState<Set<string>>(() => {
    try {
      const saved = localStorage.getItem('kf_saved');
      return saved ? new Set(JSON.parse(saved)) : new Set();
    } catch { return new Set(); }
  });
  const [activeTag, setActiveTag] = useState<string | null>(null);
  const [copiedPostId, setCopiedPostId] = useState<string | null>(null);
  const [shareStatus, setShareStatus] = useState<string | null>(null);

  // Admin Topic Generator State
  const [adminTopic, setAdminTopic] = useState('');
  const [adminSource, setAdminSource] = useState<EnterpriseSource>('Auto');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const shareTimerRef = useRef<number | null>(null);

  // Fetch from Supabase and merge with the full curriculum pool
  const fetchPosts = useCallback(async () => {
    const postMap = new Map<string, FeedPost>();

    // The pool is fetched on demand; it is the largest thing the application
    // ships and a reader who never opens the Feed should not pay for it.
    const pool = await loadCurriculum();
    pool.forEach(p => postMap.set(p.title, p));
    setIsLoadingPool(false);

    try {
      const { data, error } = await supabase.from('knowledge_posts').select('*').order('created_at', { ascending: false });
      if (data && !error) {
        data.forEach((row: any) => {
          if (row.title && row.title !== 'Shared X.com Post') {
            const post: FeedPost = {
              id: row.id,
              author: row.author,
              authorRole: row.author_role,
              avatarColor: row.avatar_color,
              title: row.title,
              summary: row.summary,
              paragraphs: row.paragraphs || [],
              bullets: row.bullets,
              proTip: row.pro_tip,
              codeSnippet: row.code_snippet,
              tags: (row.tags || []).filter((t: string) => t !== 'X'),
              readTime: row.read_time || '3 min read',
            };
            postMap.set(post.title || post.id, post);
          }
        });
      }
    } catch (err) {
      console.error('Error fetching Supabase knowledge posts:', err);
    }

    const merged = Array.from(postMap.values());
    setDbPosts(merged);
    setShuffled(shuffle(merged));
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

  // Hardcoded filter categories (clean, no X)
  const filterCategories = ['ML', 'NLP', 'Agentic', 'RAG', 'FastAPI', 'MCP', 'Fine-Tuning'];

  // Filter by category or saved
  const filtered = activeTag === 'saved'
    ? shuffled.filter(p => savedPosts.has(p.id))
    : activeTag
    ? shuffled.filter(p => p.tags.includes(activeTag))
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
      setVisibleCount(prev => Math.min(prev + BATCH_SIZE, allPosts.length));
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

  // Reset visible count when tag changes
  useEffect(() => {
    setVisibleCount(BATCH_SIZE);
  }, [activeTag]);

  const handleAdminPublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!adminTopic.trim() || isPublishing) return;

    setIsPublishing(true);
    setPublishStatus(null);

    try {
      const newArticle = generateEnterpriseArticle(adminTopic.trim(), adminSource);

      // Save to Supabase for global persistence
      const { error } = await supabase.from('knowledge_posts').insert([{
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
        read_time: newArticle.readTime
      }]);

      if (error) {
        // The database refuses anything that is not an administrator, so a
        // failure here is a permission problem, not a glitch.
        setPublishStatus(`Not published: ${error.message}`);
        return;
      }

      // Instantly prepend to active feed
      setDbPosts(prev => [newArticle, ...prev.filter(p => p.title !== newArticle.title)]);
      setShuffled(prev => [newArticle, ...prev.filter(p => p.title !== newArticle.title)]);
      setActiveTag(null);
      setPublishStatus(`Published: "${newArticle.title}"`);
      setAdminTopic('');

      setTimeout(() => {
        setPublishStatus(null);
      }, 6000);
    } catch (err) {
      console.error('Error generating article:', err);
    } finally {
      setIsPublishing(false);
    }
  };

  const handleLike = (id: string) => {
    setLikedPosts(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const handleSave = (id: string) => {
    setSavedPosts(prev => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  /** Copy a link to the article, so it can be shared. */
  const handleShare = async (post: FeedPost) => {
    const link = `${window.location.origin}${window.location.pathname}#/feed`;
    if (shareTimerRef.current !== null) {
      window.clearTimeout(shareTimerRef.current);
      shareTimerRef.current = null;
    }

    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(`${post.title} — ${link}`);
      } else {
        await window.prompt('Copy this link', `${post.title} — ${link}`);
      }
      setCopiedPostId(post.id);
      setShareStatus(`Copied link to "${post.title}".`);
      shareTimerRef.current = window.setTimeout(() => {
        setCopiedPostId(null);
        setShareStatus(null);
        shareTimerRef.current = null;
      }, 2500);
    } catch {
      // The clipboard may be refused; say so rather than failing silently.
      setCopiedPostId(null);
      setShareStatus('The link could not be copied.');
      shareTimerRef.current = window.setTimeout(() => {
        setShareStatus(null);
        shareTimerRef.current = null;
      }, 3500);
    }
  };

  useEffect(() => {
    return () => {
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
    };
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visible = allPosts.slice(0, visibleCount);

  return (
    <div className="feed-page" style={{ paddingBottom: '100px' }}>
      {/* Header */}
      <div className="feed-header u-mb-3" >
        <div>
          <div className="u-flex u-items-center u-gap-2">
            <BookOpen size={20} className="u-muted" />
            <h1 className="u-text-3xl u-heavy u-ls-tighter">
              Feed
            </h1>
          </div>
        </div>
        <div className="u-flex u-items-center u-gap-2">
          <span className="u-text-xs u-muted">
            {isLoadingPool ? 'Loading articles…' : `${dbPosts.length} articles`}
          </span>
        </div>
      </div>

      {shareStatus && (
        <div className="feed-share-status" role="status" aria-live="polite">
          {shareStatus}
        </div>
      )}

      {/* Admin Topic Publisher Box */}
      {isAdmin && (
        <div className="u-mb-5 u-radius-lg u-relative u-shadow-sm" style={{ background: 'var(--bg-card)', border: '1px solid var(--border-strong)', padding: '1.25rem' }}>
          <div className="u-flex u-items-center u-between u-mb-3 u-wrap u-gap-2">
            <div className="u-flex u-items-center u-gap-2">
              <Shield size={16} className="u-amber" />
              <span className="u-bold u-text-md u-primary">Admin Topic Publisher</span>
              <span className="badge u-text-xs u-bold"  style={{ background: 'var(--accent-amber)', color: '#000', padding: '2px 8px' }}>
                ENTERPRISE SOURCED
              </span>
            </div>
            <span className="u-text-xs u-muted">
              Sources: IBM · Google · AWS · OpenAI · Anthropic · Microsoft · NVIDIA
            </span>
          </div>

          <form onSubmit={handleAdminPublish} className="u-flex u-column u-gap-3">
            <div className="u-flex u-gap-2 u-wrap">
              <input
                type="text"
                placeholder="Enter any topic (e.g. Speculative Decoding, Direct Preference Optimization, GraphRAG)..."
                value={adminTopic}
                onChange={(e) => setAdminTopic(e.target.value)}
                className="u-border u-primary u-text-s" style={{ flex: '1 1 300px', padding: '0.75rem 1rem', borderRadius: '10px', background: 'var(--bg-primary)', outline: 'none' }}
              />
              <select
                value={adminSource}
                onChange={(e) => setAdminSource(e.target.value as EnterpriseSource)}
                className="u-border u-primary u-text-sm u-cursor-pointer" style={{ padding: '0.75rem 0.85rem', borderRadius: '10px', background: 'var(--bg-primary)', outline: 'none' }}
              >
                <option value="Auto">Auto-Detect Best Source</option>
                <option value="Anthropic">Anthropic Research</option>
                <option value="Google">Google DeepMind / Cloud</option>
                <option value="OpenAI">OpenAI Documentation</option>
                <option value="IBM">IBM Cloud Learn Hub</option>
                <option value="AWS">AWS Architecture</option>
                <option value="Microsoft">Microsoft Azure AI</option>
                <option value="NVIDIA">NVIDIA Accelerated AI</option>
              </select>
              <button
                type="submit"
                disabled={isPublishing || !adminTopic.trim()}
                className="u-flex u-items-center u-border-none u-bold u-text-s u-shadow-sm" style={{ gap: '0.4rem', padding: '0.75rem 1.25rem', borderRadius: '10px', background: 'var(--accent-amber)', color: '#000', cursor: isPublishing ? 'wait' : 'pointer', opacity: isPublishing || !adminTopic.trim() ? 0.6 : 1, transition: 'all 0.2s' }}
              >
                {isPublishing ? <Loader size={16} className="spin-animation" /> : <Sparkles size={16} />}
                {isPublishing ? 'Synthesizing...' : 'Generate & Publish'}
              </button>
            </div>

            {publishStatus && (
              <div className="u-flex u-items-center u-gap-2 u-text-sm u-semibold" style={{ color: publishStatus.startsWith('Published') ? 'var(--accent-emerald, #10b981)' : 'var(--accent-rose, #f43f5e)', background: 'rgba(16, 185, 129, 0.1)', padding: '0.5rem 0.75rem', borderRadius: '8px', border: '1px solid rgba(16, 185, 129, 0.2)' }}>
                <CheckCircle2 size={15} />
                <span>{publishStatus}</span>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Tag filter pills */}
      <div  className="hide-scrollbar u-flex u-gap-2 u-overflow-x u-pb-2 u-mb-5">
        <button
          className={`pill-btn ${!activeTag ? 'active' : ''} u-nowrap u-text-sm`}
          onClick={() => setActiveTag(null)}
          
        >
          All Topics
        </button>
        <button
          className={`pill-btn ${activeTag === 'saved' ? 'active' : ''} u-nowrap u-text-sm u-bold`}
          onClick={() => setActiveTag(activeTag === 'saved' ? null : 'saved')}
           style={{ borderColor: activeTag === 'saved' ? 'var(--accent-amber)' : undefined, color: activeTag === 'saved' ? '#000' : 'var(--accent-amber)', background: activeTag === 'saved' ? 'var(--accent-amber)' : undefined }}
        >
          ★ Saved ({savedPosts.size})
        </button>
        {filterCategories.map(tag => (
          <button
            key={tag}
            className={`pill-btn ${activeTag === tag ? 'active' : ''} u-nowrap u-text-sm`}
            onClick={() => setActiveTag(activeTag === tag ? null : tag)}
            
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Posts */}
      <div className="u-flex u-column u-gap-5">
        {visible.map((post, idx) => {
          const provenance = describeProvenance(post);

          return (
          <article
            key={post.id + '-' + idx}
            className="model-tile animate-fade-in"
            style={{ display: 'block', padding: '1.25rem 1.5rem', cursor: 'default', animationDelay: `${(idx % BATCH_SIZE) * 60}ms` }}
          >
            {/* Author row */}
            <div className="u-flex u-items-center u-gap-3 u-mb-3">
              <div
                aria-hidden="true"
                className="u-flex u-items-center u-center u-bold u-text-s u-shrink-0" style={{ background: 'var(--bg-tertiary)', color: 'var(--text-secondary)', width: 36, height: 36, borderRadius: '50%' }}
              >
                {provenance.byline.split(' ').map(n => n[0]).join('').slice(0, 2)}
              </div>
              <div className="u-flex-1">
                <div className="u-semibold u-text-md u-primary">{provenance.byline}</div>
                <div className="u-text-xs u-muted">{provenance.role}</div>
              </div>
              {provenance.generated && (
                <span className="feed-generated-badge" title="This text was produced with AI assistance">
                  AI-generated
                </span>
              )}
              <span className="u-text-xs u-muted u-nowrap">
                {post.readTime}
              </span>
            </div>

            {/* The reading column: a measure a person can read. */}
            <div className="feed-article-body">
            {/* Title */}
            <h2 className="u-text-xl u-bold u-mb-3 u-primary" style={{ lineHeight: 1.3 }}>
              {post.title}
            </h2>

            {/* Summary hook */}
            <p className="u-secondary u-mb-3 u-italic u-lh-15" style={{ fontSize: '0.95rem' }}>
              {post.summary}
            </p>

            {/* Paragraphs */}
            {post.paragraphs.map((para, i) => (
              <p key={i} className="u-primary u-mb-3" style={{ fontSize: '1rem', lineHeight: 1.7 }}>
                {para}
              </p>
            ))}

            {/* Bullets */}
            {post.bullets && post.bullets.length > 0 && (
              <ul className="u-mb-3" style={{ listStyleType: 'disc', paddingLeft: '1.25rem' }}>
                {post.bullets.map((b, i) => (
                  <li key={i} className="u-text-s u-lh-16 u-secondary" style={{ marginBottom: '0.35rem' }}>
                    <strong className="u-primary">{b.label}:</strong> {b.text}
                  </li>
                ))}
              </ul>
            )}

            {/* Code snippet */}
            {post.codeSnippet && (
              // A code block that scrolls sideways has to be reachable with the
              // keyboard: without the tab stop, a reader who cannot drag a
              // scrollbar cannot see the end of the line.
              <pre
                tabIndex={0}
                role="group"
                aria-label="Code sample, scrollable"
                className="u-p-4 u-lh-15 u-overflow-x u-mb-3 u-primary"
                style={{ background: 'var(--bg-tertiary, var(--bg-secondary))', borderRadius: '8px', fontSize: '0.78rem', border: '1px solid var(--border-light)', fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}
              >
                <code>{post.codeSnippet}</code>
              </pre>
            )}

            {/* Pro tip */}
            {post.proTip && (
              <div className="u-border u-radius-md u-lh-15 u-secondary u-mb-3" style={{ background: 'var(--accent-amber-subtle)', padding: '0.85rem 1rem', fontSize: '0.82rem' }}>
                <strong>Tip:</strong> {post.proTip}
              </div>
            )}
            </div>

            {/* Tags */}
            <div className="u-flex u-wrap u-mt-4" style={{ gap: '0.4rem' }}>
              {post.tags.map(tag => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                  aria-pressed={activeTag === tag}
                  className="u-text-xs u-cursor-pointer u-medium u-border-none" style={{ padding: '0.2rem 0.6rem', borderRadius: '4px', backgroundColor: activeTag === tag ? 'var(--accent-blue)' : 'var(--bg-secondary)', color: activeTag === tag ? '#fff' : 'var(--text-muted)', transition: 'all 0.15s ease' }}
                >
                  {tag}
                </button>
              ))}
            </div>

            {/* Actions bar */}
            <div className="u-flex u-items-center u-gap-5 u-mt-4" style={{ paddingTop: '0.75rem', borderTop: '1px solid var(--border-light)' }}>
              <button
                onClick={() => handleLike(post.id)}
                className="u-flex u-items-center u-bg-none u-border-none u-cursor-pointer u-text-sm u-medium" style={{ gap: '0.35rem', color: likedPosts.has(post.id) ? 'var(--accent-blue)' : 'var(--text-muted)', padding: '0.25rem 0' }}
              >
                <ThumbsUp size={15} fill={likedPosts.has(post.id) ? 'currentColor' : 'none'} />
                Useful
              </button>
              <button
                onClick={() => handleSave(post.id)}
                className="u-flex u-items-center u-bg-none u-border-none u-cursor-pointer u-text-sm u-medium" style={{ gap: '0.35rem', color: savedPosts.has(post.id) ? 'var(--accent-amber, #f59e0b)' : 'var(--text-muted)', padding: '0.25rem 0' }}
              >
                <Bookmark size={15} fill={savedPosts.has(post.id) ? 'currentColor' : 'none'} />
                {savedPosts.has(post.id) ? 'Saved' : 'Save'}
              </button>
              <button
                onClick={() => handleShare(post)}
                className="u-flex u-items-center u-bg-none u-border-none u-cursor-pointer u-text-sm u-medium u-muted"
                style={{ gap: '0.35rem', padding: '0.25rem 0', marginLeft: 'auto' }}
                title="Copy a link to this article"
              >
                <Share2 size={15} />
                {copiedPostId === post.id ? 'Copied' : 'Share'}
              </button>
            </div>
          </article>
          );
        })}

        {isLoadingPool && (
          <div className="u-flex u-column u-gap-5" aria-busy="true" aria-label="Loading articles">
            {[0, 1, 2].map((index) => (
              <div
                key={index}
                className="feed-skeleton"
                style={{ height: index === 0 ? 260 : 180 }}
              />
            ))}
          </div>
        )}

        {allPosts.length === 0 && !isLoadingPool && (
          <div className="empty-state u-center-text"  style={{ padding: '3rem 1.5rem' }}>
            <Bookmark size={32} className="u-muted" style={{ margin: '0 auto 0.75rem' }} />
            <h3 className="u-bold" style={{ fontSize: '1.1rem', marginBottom: '0.35rem' }}>No saved articles</h3>
            <p className="u-text-s u-muted u-mx-auto" style={{ maxWidth: '300px' }}>
              Tap the "Save" bookmark button at the bottom of any post to easily access it here.
            </p>
          </div>
        )}

        {/* Infinite scroll sentinel */}
        {allPosts.length > 0 && !hasReachedTheEnd && <div ref={sentinelRef} style={{ height: '1px' }} />}

        {/* The end of the feed. There is nothing more to show, and pretending
            otherwise is what made the list grow forever. */}
        {hasReachedTheEnd && (
          <p className="u-text-sm u-muted u-center-text" style={{ padding: '1.5rem 0 0.5rem' }}>
            That is all {allPosts.length} articles.
          </p>
        )}

        {/* Loading indicator */}
        {isLoading && (
          <div className="u-flex u-center" style={{ padding: '1.5rem 0' }}>
            <Loader size={20} className="spin-animation u-muted"  />
          </div>
        )}
      </div>

      {/* Scroll to top FAB */}
      <button
        type="button"
        onClick={scrollToTop}
        className="feed-scroll-top"
        aria-label="Back to top"
        title="Back to top"
      >
        <ChevronUp size={18} />
      </button>
    </div>
  );
};
