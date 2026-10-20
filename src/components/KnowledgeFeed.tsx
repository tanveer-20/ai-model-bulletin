import { useState, useEffect, useRef, useCallback } from 'react';
import { BookOpen, ThumbsUp, MessageSquare, Share2, ChevronUp, Loader, Bookmark, Sparkles, Shield, CheckCircle2 } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { feedPostsPool } from '../data/feedPosts';
import { generateEnterpriseArticle, type EnterpriseSource } from '../services/articleGenerator';
import { readableBackground } from '../utils/color';

export interface FeedPost {
  id: string;
  author: string;
  authorRole: string;
  avatarColor: string;
  title: string;
  summary: string;
  paragraphs: string[];
  bullets?: { label: string; text: string }[];
  proTip?: string;
  codeSnippet?: string;
  tags: string[];
  readTime: string;
}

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
  const [dbPosts, setDbPosts] = useState<FeedPost[]>(() => feedPostsPool);
  const [shuffled, setShuffled] = useState<FeedPost[]>(() => shuffle(feedPostsPool));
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

  // Admin Topic Generator State
  const [adminTopic, setAdminTopic] = useState('');
  const [adminSource, setAdminSource] = useState<EnterpriseSource>('Auto');
  const [isPublishing, setIsPublishing] = useState(false);
  const [publishStatus, setPublishStatus] = useState<string | null>(null);

  const sentinelRef = useRef<HTMLDivElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Fetch from Supabase and merge with full curriculum pool
  const fetchPosts = useCallback(async () => {
    const postMap = new Map<string, FeedPost>();
    feedPostsPool.forEach(p => postMap.set(p.title, p));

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

  // When we run out of the current shuffled set, reshuffle and append more
  // This gives truly infinite content
  const [extraPosts, setExtraPosts] = useState<FeedPost[]>([]);
  const allPosts = activeTag === 'saved'
    ? filtered
    : [...filtered, ...extraPosts.filter(p => !activeTag || p.tags.includes(activeTag))];

  const loadMore = useCallback(() => {
    if (isLoading || dbPosts.length === 0) return;
    setIsLoading(true);

    // Simulate a slight network delay for natural feel
    setTimeout(() => {
      setVisibleCount(prev => {
        const next = prev + BATCH_SIZE;
        // If we're about to exhaust current pool, generate more by reshuffling dbPosts
        if (next >= allPosts.length) {
          // Prevent infinite looping of the same post if the filter has very few matches
          const matchingInDb = dbPosts.filter(p => !activeTag || p.tags.includes(activeTag));
          if (matchingInDb.length > 0 && matchingInDb.length < 3) {
            // We have too few posts to do a satisfying infinite scroll loop, so we stop here.
            return prev;
          }
          
          const newBatch = shuffle(dbPosts).map((p, i) => ({
            ...p,
            id: `${p.id}-gen-${Date.now()}-${i}`,
          }));
          setExtraPosts(prev => [...prev, ...newBatch]);
        }
        return next;
      });
      setIsLoading(false);
    }, 300);
  }, [isLoading, allPosts.length, dbPosts, activeTag]);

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

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visible = allPosts.slice(0, visibleCount);

  return (
    <div className="feed-page" ref={scrollContainerRef} style={{ paddingBottom: '100px' }}>
      {/* Header */}
      <div className="feed-header" style={{ marginBottom: '0.75rem' }}>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <BookOpen size={20} style={{ color: 'var(--accent-blue)' }} />
            <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>
              Feed
            </h1>
          </div>
          <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.15rem' }}>
            Best practices · Deep dives · Zero fluff
          </p>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
          <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            {dbPosts.length}+ articles
          </span>
        </div>
      </div>

      {/* Admin Topic Publisher Box */}
      {isAdmin && (
        <div style={{
          marginBottom: '1.25rem',
          background: 'var(--bg-card)',
          border: '1px solid var(--border-strong)',
          borderRadius: 'var(--radius-lg)',
          padding: '1.25rem',
          position: 'relative',
          boxShadow: 'var(--shadow-sm)'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem', flexWrap: 'wrap', gap: '0.5rem' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Shield size={16} style={{ color: 'var(--accent-amber)' }} />
              <span style={{ fontWeight: 700, fontSize: '0.9rem', color: 'var(--text-primary)' }}>Admin Topic Publisher</span>
              <span className="badge" style={{ fontSize: '0.75rem', background: 'var(--accent-amber)', color: '#000', fontWeight: 700, padding: '2px 8px' }}>
                ENTERPRISE SOURCED
              </span>
            </div>
            <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              Sources: IBM · Google · AWS · OpenAI · Anthropic · Microsoft · NVIDIA
            </span>
          </div>

          <form onSubmit={handleAdminPublish} style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
              <input
                type="text"
                placeholder="Enter any topic (e.g. Speculative Decoding, Direct Preference Optimization, GraphRAG)..."
                value={adminTopic}
                onChange={(e) => setAdminTopic(e.target.value)}
                style={{
                  flex: '1 1 300px',
                  padding: '0.75rem 1rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '0.85rem',
                  outline: 'none'
                }}
              />
              <select
                value={adminSource}
                onChange={(e) => setAdminSource(e.target.value as EnterpriseSource)}
                style={{
                  padding: '0.75rem 0.85rem',
                  borderRadius: '10px',
                  border: '1px solid var(--border-subtle)',
                  background: 'var(--bg-primary)',
                  color: 'var(--text-primary)',
                  fontSize: '0.8rem',
                  outline: 'none',
                  cursor: 'pointer'
                }}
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
                style={{
                  display: 'flex',
                  alignItems: 'center',
                  gap: '0.4rem',
                  padding: '0.75rem 1.25rem',
                  borderRadius: '10px',
                  border: 'none',
                  background: 'var(--accent-amber)',
                  color: '#000',
                  fontWeight: 700,
                  fontSize: '0.85rem',
                  cursor: isPublishing ? 'wait' : 'pointer',
                  opacity: isPublishing || !adminTopic.trim() ? 0.6 : 1,
                  transition: 'all 0.2s',
                  boxShadow: 'var(--shadow-sm)'
                }}
              >
                {isPublishing ? <Loader size={16} className="spin-animation" /> : <Sparkles size={16} />}
                {isPublishing ? 'Synthesizing...' : 'Generate & Publish'}
              </button>
            </div>

            {publishStatus && (
              <div style={{
                display: 'flex',
                alignItems: 'center',
                gap: '0.5rem',
                fontSize: '0.8rem',
                color: publishStatus.startsWith('Published')
                  ? 'var(--accent-emerald, #10b981)'
                  : 'var(--accent-rose, #f43f5e)',
                fontWeight: 600,
                background: 'rgba(16, 185, 129, 0.1)',
                padding: '0.5rem 0.75rem',
                borderRadius: '8px',
                border: '1px solid rgba(16, 185, 129, 0.2)'
              }}>
                <CheckCircle2 size={15} />
                <span>{publishStatus}</span>
              </div>
            )}
          </form>
        </div>
      )}

      {/* Tag filter pills */}
      <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem', marginBottom: '1.25rem' }} className="hide-scrollbar">
        <button
          className={`pill-btn ${!activeTag ? 'active' : ''}`}
          onClick={() => setActiveTag(null)}
          style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}
        >
          All Topics
        </button>
        <button
          className={`pill-btn ${activeTag === 'saved' ? 'active' : ''}`}
          onClick={() => setActiveTag(activeTag === 'saved' ? null : 'saved')}
          style={{
            whiteSpace: 'nowrap',
            fontSize: '0.8rem',
            borderColor: activeTag === 'saved' ? 'var(--accent-amber)' : undefined,
            color: activeTag === 'saved' ? '#000' : 'var(--accent-amber)',
            background: activeTag === 'saved' ? 'var(--accent-amber)' : undefined,
            fontWeight: 700
          }}
        >
          ★ Saved ({savedPosts.size})
        </button>
        {filterCategories.map(tag => (
          <button
            key={tag}
            className={`pill-btn ${activeTag === tag ? 'active' : ''}`}
            onClick={() => setActiveTag(activeTag === tag ? null : tag)}
            style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}
          >
            {tag}
          </button>
        ))}
      </div>

      {/* Posts */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {visible.map((post, idx) => (
          <article
            key={post.id + '-' + idx}
            className="model-tile animate-fade-in"
            style={{ display: 'block', padding: '1.25rem 1.5rem', cursor: 'default', animationDelay: `${(idx % BATCH_SIZE) * 60}ms` }}
          >
            {/* Author row */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
              <div
                aria-hidden="true"
                style={{
                  backgroundColor: readableBackground(post.avatarColor),
                  width: 36, height: 36, borderRadius: '50%',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  color: '#fff', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0,
                }}
              >
                {post.author.split(' ').map(n => n[0]).join('')}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{post.author}</div>
                <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{post.authorRole}</div>
              </div>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
                {post.readTime}
              </span>
            </div>

            {/* Title */}
            <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.75rem', color: 'var(--text-primary)', lineHeight: 1.3 }}>
              {post.title}
            </h2>

            {/* Summary hook */}
            <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)', marginBottom: '0.75rem', fontStyle: 'italic', lineHeight: 1.5 }}>
              {post.summary}
            </p>

            {/* Paragraphs */}
            {post.paragraphs.map((para, i) => (
              <p key={i} style={{ fontSize: '0.88rem', lineHeight: 1.65, color: 'var(--text-primary)', marginBottom: '0.75rem' }}>
                {para}
              </p>
            ))}

            {/* Bullets */}
            {post.bullets && post.bullets.length > 0 && (
              <ul style={{ listStyleType: 'disc', paddingLeft: '1.25rem', marginBottom: '0.75rem' }}>
                {post.bullets.map((b, i) => (
                  <li key={i} style={{ fontSize: '0.85rem', lineHeight: 1.6, color: 'var(--text-secondary)', marginBottom: '0.35rem' }}>
                    <strong style={{ color: 'var(--text-primary)' }}>{b.label}:</strong> {b.text}
                  </li>
                ))}
              </ul>
            )}

            {/* Code snippet */}
            {post.codeSnippet && (
              <pre style={{
                background: 'var(--bg-tertiary, var(--bg-secondary))',
                borderRadius: '8px',
                padding: '1rem',
                fontSize: '0.78rem',
                lineHeight: 1.5,
                overflowX: 'auto',
                marginBottom: '0.75rem',
                border: '1px solid var(--border-light)',
                fontFamily: "'JetBrains Mono', 'Fira Code', monospace",
                color: 'var(--text-primary)',
              }}>
                <code>{post.codeSnippet}</code>
              </pre>
            )}

            {/* Pro tip */}
            {post.proTip && (
              <div style={{
                background: 'var(--accent-blue-subtle)',
                border: '1px solid var(--border-subtle)',
                borderRadius: 'var(--radius-md)',
                padding: '0.85rem 1rem',
                fontSize: '0.82rem',
                lineHeight: 1.5,
                color: 'var(--text-secondary)',
                marginBottom: '0.75rem',
              }}>
                <strong style={{ color: 'var(--accent-blue)' }}>💡 Pro Tip:</strong> {post.proTip}
              </div>
            )}

            {/* Tags */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '1rem' }}>
              {post.tags.map(tag => (
                <span
                  key={tag}
                  onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                  style={{
                    fontSize: '0.75rem',
                    padding: '0.2rem 0.6rem',
                    borderRadius: '4px',
                    backgroundColor: activeTag === tag ? 'var(--accent-blue)' : 'var(--bg-secondary)',
                    color: activeTag === tag ? '#fff' : 'var(--text-muted)',
                    cursor: 'pointer',
                    fontWeight: 500,
                    transition: 'all 0.15s ease',
                  }}
                >
                  {tag}
                </span>
              ))}
            </div>

            {/* Actions bar */}
            <div style={{
              display: 'flex', alignItems: 'center', gap: '1.25rem',
              marginTop: '1rem', paddingTop: '0.75rem',
              borderTop: '1px solid var(--border-light)',
            }}>
              <button
                onClick={() => handleLike(post.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.35rem',
                  color: likedPosts.has(post.id) ? 'var(--accent-blue)' : 'var(--text-muted)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '0.8rem', fontWeight: 500, padding: '0.25rem 0',
                }}
              >
                <ThumbsUp size={15} fill={likedPosts.has(post.id) ? 'currentColor' : 'none'} />
                Useful
              </button>
              <button style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem',
                color: 'var(--text-muted)', background: 'none', border: 'none',
                cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, padding: '0.25rem 0',
              }}>
                <MessageSquare size={15} />
                Discuss
              </button>
              <button
                onClick={() => handleSave(post.id)}
                style={{
                  display: 'flex', alignItems: 'center', gap: '0.35rem',
                  color: savedPosts.has(post.id) ? 'var(--accent-amber, #f59e0b)' : 'var(--text-muted)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: '0.8rem', fontWeight: 500, padding: '0.25rem 0',
                }}
              >
                <Bookmark size={15} fill={savedPosts.has(post.id) ? 'currentColor' : 'none'} />
                {savedPosts.has(post.id) ? 'Saved' : 'Save'}
              </button>
              <button style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem',
                color: 'var(--text-muted)', background: 'none', border: 'none',
                cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, padding: '0.25rem 0',
                marginLeft: 'auto',
              }}
                aria-label="Share article"
                title="Share article"
              >
                <Share2 size={15} />
              </button>
            </div>
          </article>
        ))}

        {allPosts.length === 0 && (
          <div className="empty-state" style={{ padding: '3rem 1.5rem', textAlign: 'center' }}>
            <Bookmark size={32} style={{ color: 'var(--text-muted)', margin: '0 auto 0.75rem' }} />
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '0.35rem' }}>No saved articles</h3>
            <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', maxWidth: '300px', margin: '0 auto' }}>
              Tap the "Save" bookmark button at the bottom of any post to easily access it here.
            </p>
          </div>
        )}

        {/* Infinite scroll sentinel */}
        {allPosts.length > 0 && <div ref={sentinelRef} style={{ height: '1px' }} />}

        {/* Loading indicator */}
        {isLoading && (
          <div style={{ display: 'flex', justifyContent: 'center', padding: '1.5rem 0' }}>
            <Loader size={20} className="spin-animation" style={{ color: 'var(--text-muted)' }} />
          </div>
        )}
      </div>

      {/* Scroll to top FAB */}
      <button
        onClick={scrollToTop}
        style={{
          position: 'fixed',
          bottom: '80px',
          right: '1rem',
          width: '40px', height: '40px',
          borderRadius: '50%',
          background: 'var(--bg-primary)',
          border: '1px solid var(--border-light)',
          color: 'var(--text-primary)',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
          boxShadow: '0 2px 8px rgba(0,0,0,0.2)',
          zIndex: 50,
          transition: 'transform 0.2s ease',
        }}
        title="Back to top"
      >
        <ChevronUp size={18} />
      </button>
    </div>
  );
};
