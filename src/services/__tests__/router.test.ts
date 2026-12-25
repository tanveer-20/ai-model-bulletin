import { describe, expect, it } from 'vitest';
import { formatHash, parseHash } from '../router';

describe('parseHash', () => {
  it('reads a page route', () => {
    expect(parseHash('#/compare')).toEqual({ kind: 'page', page: 'compare' });
    expect(parseHash('#/feed')).toEqual({ kind: 'page', page: 'feed' });
    expect(parseHash('#/live')).toEqual({ kind: 'page', page: 'live' });
    expect(parseHash('#/settings')).toEqual({ kind: 'page', page: 'settings' });
  });

  it('reads a model route', () => {
    expect(parseHash('#/models/gpt-5-6-sol')).toEqual({ kind: 'model', modelId: 'gpt-5-6-sol' });
  });

  it('decodes an encoded model id', () => {
    expect(parseHash('#/models/openrouter%3Aopenai%2Fgpt-5.6')).toEqual({
      kind: 'model',
      modelId: 'openrouter:openai/gpt-5.6',
    });
  });

  it('falls back to the radar for an empty or unknown hash', () => {
    expect(parseHash('')).toEqual({ kind: 'page', page: 'models' });
    expect(parseHash('#')).toEqual({ kind: 'page', page: 'models' });
    expect(parseHash('#/')).toEqual({ kind: 'page', page: 'models' });
    expect(parseHash('#/nonsense')).toEqual({ kind: 'page', page: 'models' });
  });

  it('reads a half-typed link without throwing', () => {
    expect(parseHash('#/models/%')).toEqual({ kind: 'model', modelId: '%' });
  });

  it('ignores a query string', () => {
    expect(parseHash('#/compare?from=radar')).toEqual({ kind: 'page', page: 'compare' });
  });
});

describe('formatHash', () => {
  it('writes a page route', () => {
    expect(formatHash({ kind: 'page', page: 'settings' })).toBe('#/settings');
  });

  it('writes and escapes a model route', () => {
    expect(formatHash({ kind: 'model', modelId: 'gpt-5-6-sol' })).toBe('#/models/gpt-5-6-sol');
    expect(formatHash({ kind: 'model', modelId: 'openrouter:openai/gpt-5.6' })).toBe(
      '#/models/openrouter%3Aopenai%2Fgpt-5.6'
    );
  });

  it('round-trips', () => {
    const routes = [
      { kind: 'page', page: 'models' },
      { kind: 'page', page: 'compare' },
      { kind: 'model', modelId: 'gpt-5-6-sol' },
      { kind: 'model', modelId: 'openrouter:openai/gpt-5.6' },
    ] as const;

    for (const route of routes) {
      expect(parseHash(formatHash(route))).toEqual(route);
    }
  });
});
