import { useState, useEffect, useRef, useCallback } from 'react';
import { BookOpen, ThumbsUp, MessageSquare, Share2, ChevronUp, Loader, Bookmark, Plus } from 'lucide-react';
import { supabase } from '../supabaseClient';
import { Tweet } from 'react-tweet';
import { feedPostsPool } from '../data/feedPosts';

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
  tweetId?: string;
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

export const KnowledgeFeed: React.FC = () => {
  const [dbPosts, setDbPosts] = useState<FeedPost[]>(() => feedPostsPool);
  const [shuffled, setShuffled] = useState<FeedPost[]>(() => shuffle(feedPostsPool));
  const [visibleCount, setVisibleCount] = useState(BATCH_SIZE);
  const [isLoading, setIsLoading] = useState(false);
  const [isInitialLoad, setIsInitialLoad] = useState(false);
  const [newTweetUrl, setNewTweetUrl] = useState('');
  const [isAddingTweet, setIsAddingTweet] = useState(false);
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
            tags: row.tags || [],
            readTime: row.read_time || '3 min read',
            tweetId: row.tweet_id
          };
          postMap.set(post.title || post.id, post);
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

  // Hardcoded filter categories
  const filterCategories = ['X', 'ML', 'NLP', 'Agentic', 'RAG', 'FastAPI', 'MCP', 'Fine-Tuning'];

  // Filter by category if active
  const filtered = activeTag
    ? shuffled.filter(p => p.tags.includes(activeTag))
    : shuffled;

  // When we run out of the current shuffled set, reshuffle and append more
  // This gives truly infinite content
  const [extraPosts, setExtraPosts] = useState<FeedPost[]>([]);
  const allPosts = [...filtered, ...extraPosts.filter(p => !activeTag || p.tags.includes(activeTag))];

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

  const handleLike = (id: string) => {
    setLikedPosts(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSave = (id: string) => {
    setSavedPosts(prev => {
      const next = new Set(prev);
      next.has(id) ? next.delete(id) : next.add(id);
      return next;
    });
  };

  const handleSubmitTweet = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTweetUrl) return;
    
    // Extract tweet ID from URL
    const match = newTweetUrl.match(/(?:x\.com|twitter\.com)\/(?:[a-zA-Z0-9_]+)\/status\/([0-9]+)/);
    if (!match || !match[1]) {
      alert("Invalid X/Twitter URL. Please paste a full link like https://x.com/username/status/12345");
      return;
    }
    
    const tweetId = match[1];
    setIsAddingTweet(true);
    
    const newPost = {
      id: `tweet-${tweetId}-${Date.now()}`,
      author: 'X User',
      author_role: 'Community',
      avatar_color: '#000000',
      title: 'Shared X.com Post',
      summary: 'A custom post imported from X.',
      paragraphs: [],
      tags: ['X'],
      read_time: '1 min read',
      tweet_id: tweetId
    };
    
    const { error } = await supabase.from('knowledge_posts').insert([newPost]);
    setIsAddingTweet(false);
    setNewTweetUrl('');
    
    if (error) {
      console.error('Error adding tweet:', error.message);
      alert('Failed to add post. Please ensure you ran the SQL update script.');
    } else {
      fetchPosts();
    }
  };

  const scrollToTop = () => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const visible = allPosts.slice(0, visibleCount);

  if (isInitialLoad) {
    return (
      <div className="feed-page" style={{ display: 'flex', justifyContent: 'center', paddingTop: '4rem' }}>
        <Loader size={32} className="spin-animation" style={{ color: 'var(--accent-blue)' }} />
      </div>
    );
  }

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

      {/* Tag filter pills */}
      <div style={{ display: 'flex', gap: '0.5rem', overflowX: 'auto', paddingBottom: '0.5rem', marginBottom: '1rem' }} className="hide-scrollbar">
        <button
          className={`pill-btn ${!activeTag ? 'active' : ''}`}
          onClick={() => setActiveTag(null)}
          style={{ whiteSpace: 'nowrap', fontSize: '0.8rem' }}
        >
          All Topics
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

      {/* Add X.com link form */}
      <div style={{ marginBottom: '1.5rem', background: 'var(--bg-secondary)', padding: '1rem', borderRadius: '8px', border: '1px solid var(--border-light)' }}>
        <form onSubmit={handleSubmitTweet} style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', width: '32px', height: '32px', background: '#000', color: '#fff', borderRadius: '50%' }}>
            X
          </div>
          <input 
            type="text" 
            placeholder="Paste X.com post link..." 
            value={newTweetUrl}
            onChange={(e) => setNewTweetUrl(e.target.value)}
            style={{ flex: 1, padding: '0.5rem 1rem', borderRadius: '6px', border: '1px solid var(--border-light)', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}
          />
          <button 
            type="submit" 
            disabled={isAddingTweet || !newTweetUrl}
            className="pill-btn active"
            style={{ display: 'flex', alignItems: 'center', gap: '0.25rem' }}
          >
            {isAddingTweet ? <Loader size={14} className="spin-animation" /> : <Plus size={14} />}
            Add
          </button>
        </form>
      </div>

      {/* Posts */}
      <div style={{ display: 'flex', flexDirection: 'column', gap: '1.25rem' }}>
        {visible.map((post, idx) => (
          <article
            key={post.id + '-' + idx}
            className="model-tile animate-fade-in"
            style={{ display: 'block', padding: '1.25rem 1.5rem', cursor: 'default', animationDelay: `${(idx % BATCH_SIZE) * 60}ms` }}
          >
            {post.tweetId ? (
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <Tweet id={post.tweetId} />
              </div>
            ) : (
              <>
                {/* Author row */}
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '0.75rem' }}>
                  <div style={{
                    backgroundColor: post.avatarColor,
                    width: 36, height: 36, borderRadius: '50%',
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    color: '#fff', fontWeight: 700, fontSize: '0.85rem', flexShrink: 0,
                  }}>
                    {post.author.split(' ').map(n => n[0]).join('')}
                  </div>
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: 600, fontSize: '0.9rem', color: 'var(--text-primary)' }}>{post.author}</div>
                    <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{post.authorRole}</div>
                  </div>
                  <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)', whiteSpace: 'nowrap' }}>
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
                    background: 'var(--bg-secondary)',
                    borderLeft: '3px solid var(--accent-blue)',
                    borderRadius: '0 8px 8px 0',
                    padding: '0.75rem 1rem',
                    fontSize: '0.82rem',
                    lineHeight: 1.5,
                    color: 'var(--text-secondary)',
                    marginBottom: '0.75rem',
                  }}>
                    <strong style={{ color: 'var(--accent-blue)' }}>💡 Pro Tip:</strong> {post.proTip}
                  </div>
                )}
              </>
            )}

            {/* Tags */}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.4rem', marginTop: '1rem' }}>
              {post.tags.map(tag => (
                <span
                  key={tag}
                  onClick={() => setActiveTag(activeTag === tag ? null : tag)}
                  style={{
                    fontSize: '0.72rem',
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
                Save
              </button>
              <button style={{
                display: 'flex', alignItems: 'center', gap: '0.35rem',
                color: 'var(--text-muted)', background: 'none', border: 'none',
                cursor: 'pointer', fontSize: '0.8rem', fontWeight: 500, padding: '0.25rem 0',
                marginLeft: 'auto',
              }}>
                <Share2 size={15} />
              </button>
            </div>
          </article>
        ))}

        {/* Infinite scroll sentinel */}
        <div ref={sentinelRef} style={{ height: '1px' }} />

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
