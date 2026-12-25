import { describe, expect, it, vi } from 'vitest';
import {
  emptyFeedMessage,
  mergePublishedPosts,
  rekeyMarks,
  rowToPost,
  withTimeout,
  type KnowledgePostRow,
} from '../pool';
import type { FeedPost } from '../provenance';

const post = (id: string, title = id): FeedPost => ({
  id,
  author: 'a',
  authorRole: 'r',
  avatarColor: '#000',
  title,
  summary: 's',
  paragraphs: [],
  tags: [],
  readTime: '1 min read',
});

describe('mergePublishedPosts', () => {
  it('replaces a curriculum post in place, under the id saves are kept by, and appends new ones', () => {
    const merged = mergePublishedPosts([post('a'), post('b')], [post('db-b', 'b'), post('c')]);
    expect(merged.map((p) => p.id)).toEqual(['a', 'b', 'c']);
  });
});

describe('rekeyMarks', () => {
  it('moves a save made under a published id to the id its article keeps', () => {
    expect([...rekeyMarks(new Set(['db-b', 'x']), [post('b')], [post('db-b', 'b')])]).toEqual(['b', 'x']);
  });
});

describe('rowToPost', () => {
  it('drops untitled and shared X rows and strips the X tag', () => {
    const row = { id: '1', title: 'T', tags: ['ML', 'X'] } as KnowledgePostRow;
    expect(rowToPost(row)?.tags).toEqual(['ML']);
    expect(rowToPost({ ...row, title: 'Shared X.com Post' })).toBeNull();
    expect(rowToPost({ ...row, title: '' })).toBeNull();
  });
});

describe('withTimeout', () => {
  it('falls back when the promise never settles, so the Feed does not wait forever', async () => {
    vi.useFakeTimers();
    const pending = withTimeout(new Promise<string>(() => {}), 100, 'fallback');
    vi.advanceTimersByTime(100);
    await expect(pending).resolves.toBe('fallback');
    vi.useRealTimers();
  });

  it('falls back when the promise rejects', async () => {
    await expect(withTimeout(Promise.reject(new Error('x')), 100, 'fallback')).resolves.toBe('fallback');
  });
});

describe('emptyFeedMessage', () => {
  it('only talks about saved articles on the Saved tab', () => {
    expect(emptyFeedMessage('saved').title).toBe('No saved articles');
    expect(emptyFeedMessage(null).title).not.toMatch(/saved/i);
    expect(emptyFeedMessage('RAG').title).toBe('No RAG articles yet');
  });
});
