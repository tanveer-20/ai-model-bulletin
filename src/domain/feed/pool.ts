/**
 * The Feed's article pool.
 *
 * The bundled curriculum is the pool; published posts from the server are
 * layered over it when (and if) they arrive. The curriculum must never wait
 * on the server: when the server was slow or unreachable the Feed said
 * "0 articles" with a full curriculum already in memory.
 */
import type { FeedPost } from './provenance';

/** How long the Feed waits for published posts before giving up on them. */
export const REMOTE_POSTS_TIMEOUT_MS = 8000;

/** A `knowledge_posts` row as the server returns it. */
export interface KnowledgePostRow {
  id: string;
  author: string;
  author_role: string;
  avatar_color: string;
  title: string;
  summary: string;
  paragraphs?: string[] | null;
  bullets?: { label: string; text: string }[];
  pro_tip?: string;
  code_snippet?: string;
  tags?: string[] | null;
  read_time?: string | null;
}

export function rowToPost(row: KnowledgePostRow): FeedPost | null {
  if (!row || !row.title || row.title === 'Shared X.com Post') return null;
  return {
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
    tags: (row.tags || []).filter((t) => t !== 'X'),
    readTime: row.read_time || '3 min read',
  };
}

/**
 * Layer published posts over the list on screen. A published post with the
 * title of a curriculum post replaces it where it stands; a new one joins
 * the end. Nothing already on screen moves.
 */
export function mergePublishedPosts(current: FeedPost[], published: FeedPost[]): FeedPost[] {
  const byTitle = new Map(published.map((post) => [post.title, post]));
  const merged = current.map((post) => {
    const replacement = byTitle.get(post.title);
    if (!replacement) return post;
    byTitle.delete(post.title);
    // The reader's saves and likes are kept by id, so the id stays.
    return { ...replacement, id: post.id };
  });
  return [...merged, ...byTitle.values()];
}

/**
 * Saves and likes made while a published copy still replaced the id. Each one
 * moves to the id its article goes by now.
 */
export function rekeyMarks(marks: Set<string>, current: FeedPost[], published: FeedPost[]): Set<string> {
  const idByTitle = new Map(current.map((post) => [post.title, post.id]));
  const keptId = new Map(published.map((post) => [post.id, idByTitle.get(post.title) ?? post.id]));
  return new Set([...marks].map((id) => keptId.get(id) ?? id));
}

/** Resolve to `fallback` if `promise` has not settled within `ms`. */
export function withTimeout<T>(promise: PromiseLike<T>, ms: number, fallback: T): Promise<T> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => resolve(fallback), ms);
    Promise.resolve(promise).then(
      (value) => {
        clearTimeout(timer);
        resolve(value);
      },
      () => {
        clearTimeout(timer);
        resolve(fallback);
      }
    );
  });
}

/** What an empty Feed should say, which depends on what is being looked at. */
export function emptyFeedMessage(activeTag: string | null): { title: string; body: string } {
  if (activeTag === 'saved') {
    return {
      title: 'No saved articles',
      body: 'Tap the "Save" bookmark button at the bottom of any post to easily access it here.',
    };
  }
  if (activeTag) {
    return { title: `No ${activeTag} articles yet`, body: 'Try another topic, or All Topics.' };
  }
  return { title: 'No articles yet', body: 'The article pool could not be loaded. Try again in a moment.' };
}
