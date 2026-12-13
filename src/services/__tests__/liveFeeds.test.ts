import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchLiveAINews } from '../liveFeeds';
import { formatClock } from '../../domain/feed/liveWire';

describe('fetchLiveAINews', () => {
  afterEach(() => vi.unstubAllGlobals());

  it('does not date sample stories as though they were recent', async () => {
    // The defect this replaces: with the wire unreachable, illustrative
    // stories still said "1 hour ago", "1 day ago".
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));

    const result = await fetchLiveAINews();

    expect(result.freshness).toBe('sample');
    expect(result.data.length).toBeGreaterThan(0);
    for (const story of result.data) expect(story.timeAgo).not.toMatch(/ago/);
  });
});

describe('formatClock', () => {
  it('reads the time the same way as the catalogue status does', () => {
    const at = new Date(2026, 11, 13, 19, 42).getTime();
    expect(formatClock(at)).toBe(new Date(at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
  });
});
