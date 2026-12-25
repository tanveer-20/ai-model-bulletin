import { describe, expect, it } from 'vitest';
import {
  describeSource,
  describeWindow,
  nextLimit,
  visibleSlice,
  WIRE_PAGE_SIZE,
  type WireSourceState,
} from '../liveWire';

function state(overrides: Partial<WireSourceState> = {}): WireSourceState {
  return {
    freshness: 'live',
    fetchedAt: new Date(2026, 0, 1, 9, 30).getTime(),
    count: 468,
    ...overrides,
  };
}

describe('describeSource', () => {
  it('labels a live source as live', () => {
    const status = describeSource('openrouter', state());

    expect(status.label).toBe('Live');
    expect(status.illustrative).toBe(false);
  });

  it('says when the source was read', () => {
    const status = describeSource('openrouter', state());

    expect(status.readAt).toContain('Read at');
    expect(status.detail).toContain('OpenRouter');
  });

  it('says a source was unreachable when only a stand-in is held', () => {
    const status = describeSource('news', state({ freshness: 'sample' }));

    expect(status.label).toBe('Unreachable');
    expect(status.illustrative).toBe(true);
    expect(status.detail).toContain('Hacker News could not be reached');
  });

  it('copes with a source that has not been read yet', () => {
    const status = describeSource('news', state({ fetchedAt: null }));

    expect(status.readAt).toBe('Not yet read');
  });
});

describe('visibleSlice', () => {
  it('shows only what was asked for', () => {
    const items = Array.from({ length: 100 }, (_, i) => i);

    expect(visibleSlice(items, 30)).toHaveLength(30);
  });

  it('never shows more than there is', () => {
    expect(visibleSlice([1, 2], 30)).toHaveLength(2);
  });

  it('never shows a negative number', () => {
    expect(visibleSlice([1, 2], -5)).toHaveLength(0);
  });
});

describe('nextLimit', () => {
  it('adds a page at a time', () => {
    expect(nextLimit(30, 468)).toBe(60);
  });

  it('never goes past the end', () => {
    expect(nextLimit(450, 468)).toBe(468);
    expect(nextLimit(468, 468)).toBe(468);
  });

  it('uses the page size', () => {
    expect(nextLimit(WIRE_PAGE_SIZE, 468, WIRE_PAGE_SIZE)).toBe(60);
  });
});

describe('describeWindow', () => {
  it('says how much of the list is on screen', () => {
    expect(describeWindow(30, 468)).toBe('Showing 30 of 468');
  });

  it('says when everything is on screen', () => {
    expect(describeWindow(468, 468)).toBe('Showing all 468');
  });

  it('copes with an empty list', () => {
    expect(describeWindow(0, 0)).toBe('Nothing to show');
  });
});
