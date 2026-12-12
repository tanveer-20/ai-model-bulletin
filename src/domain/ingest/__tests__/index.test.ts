import { describe, expect, it } from 'vitest';
import { ingestOpenRouter } from '../index';
import type { OpenRouterModel } from '../openrouter';

const NOW = new Date('2026-10-21T12:00:00.000Z');
const DAY = 86_400;

function model(id: string, overrides: Partial<OpenRouterModel> = {}): OpenRouterModel {
  return {
    id,
    name: id.split('/').pop() ?? id,
    created: Math.floor(NOW.getTime() / 1000) - 2 * DAY,
    context_length: 128_000,
    pricing: { prompt: '0.000002', completion: '0.000008' },
    architecture: { modality: 'text->text', instruct_type: 'Transformer' },
    ...overrides,
  };
}

describe('ingestOpenRouter', () => {
  it('reports a release that was not in the catalog as new', () => {
    const result = ingestOpenRouter({
      models: [model('meta/muse-wonder')],
      existingIds: new Set(),
      now: NOW,
    });

    expect(result.newCount).toBe(1);
    expect(result.newEntries.map((entry) => entry.record.id)).toEqual(['openrouter:meta/muse-wonder']);
  });

  it('does not report a release that is already in the catalog as new', () => {
    // The defect this replaces: the diff was computed against the base
    // catalog only, so every cached release was announced as new on every
    // sync and the UI said "30 new model drops" on a cold load.
    const result = ingestOpenRouter({
      models: [model('meta/muse-wonder')],
      existingIds: new Set(['openrouter:meta/muse-wonder']),
      now: NOW,
    });

    expect(result.newCount).toBe(0);
    expect(result.newEntries).toHaveLength(0);
    expect(result.updatedEntries.map((entry) => entry.record.id)).toEqual(['openrouter:meta/muse-wonder']);
  });

  it('separates new releases from known ones', () => {
    const result = ingestOpenRouter({
      models: [model('meta/muse-wonder'), model('openai/gpt-5.6-sol')],
      existingIds: new Set(['openrouter:openai/gpt-5.6-sol']),
      now: NOW,
    });

    expect(result.newCount).toBe(1);
    expect(result.newEntries.map((e) => e.record.id)).toEqual(['openrouter:meta/muse-wonder']);
    expect(result.updatedEntries.map((e) => e.record.id)).toEqual(['openrouter:openai/gpt-5.6-sol']);
  });

  it('caps the number of releases admitted in one pass', () => {
    const models = Array.from({ length: 5 }, (_, index) => model(`meta/model-${index}`));

    const result = ingestOpenRouter({ models, existingIds: new Set(), now: NOW, limit: 2 });

    expect(result.newEntries).toHaveLength(2);
    expect(result.newCount).toBe(2);
  });

  it('attaches sourced benchmark observations', () => {
    const result = ingestOpenRouter({
      models: [model('meta/muse-wonder')],
      existingIds: new Set(),
      now: NOW,
      benchmarkRows: [
        {
          model_id: 'meta/muse-wonder',
          sweBench: 83.4,
          math500: null,
          chatbotArenaElo: 1442,
        },
      ],
    });

    const entry = result.newEntries[0];

    expect(entry.benchmarks.sweBench?.value).toBe(83.4);
    expect(entry.benchmarks.sweBench?.source).toBe('external-benchmarks');
    expect(entry.benchmarks.sweBench?.observedAt).toBe(NOW.toISOString());
    expect(entry.benchmarks.sweBench?.method).toBe('reported');
  });

  it('leaves a benchmark unknown rather than zero when the source has no value', () => {
    const result = ingestOpenRouter({
      models: [model('meta/muse-wonder')],
      existingIds: new Set(),
      now: NOW,
      benchmarkRows: [{ model_id: 'meta/muse-wonder', sweBench: 83.4, math500: null }],
    });

    const entry = result.newEntries[0];

    expect(entry.benchmarks.math500).toBeUndefined();
    expect(entry.benchmarks.sweBench?.value).toBe(83.4);
  });

  it('never invents a benchmark when there is no source row at all', () => {
    const result = ingestOpenRouter({
      models: [model('meta/muse-wonder')],
      existingIds: new Set(),
      now: NOW,
    });

    expect(Object.keys(result.newEntries[0].benchmarks)).toHaveLength(0);
  });

  it('skips releases that are not noteworthy', () => {
    const result = ingestOpenRouter({
      models: [
        model('someone/old-small-thing', {
          created: Math.floor(NOW.getTime() / 1000) - 200 * DAY,
          context_length: 4_000,
        }),
      ],
      existingIds: new Set(),
      now: NOW,
    });

    expect(result.newCount).toBe(0);
    expect(result.newEntries).toHaveLength(0);
  });

  it('is stable when the same payload is ingested twice', () => {
    const models = [model('meta/muse-wonder'), model('openai/gpt-5.6-sol')];

    const first = ingestOpenRouter({ models, existingIds: new Set(), now: NOW });
    const known = new Set(first.newEntries.map((entry) => entry.record.id));
    const second = ingestOpenRouter({ models, existingIds: known, now: NOW });

    expect(first.newCount).toBe(2);
    expect(second.newCount).toBe(0);
    expect(second.updatedEntries).toHaveLength(2);
  });

  it('excludes floating aliases and non-primary routing-tier endpoints', () => {
    const result = ingestOpenRouter({
      models: [
        model('openai/gpt-6.3-astra'),
        model('openai/gpt-6.3-astra:batch'),
        model('qwen/qwen4-35b-a3b:tee'),
        model('meta/muse-wonder:extended'),
        model('meta/muse-wonder:thinking'),
        model('meta/muse-wonder:nitro'),
        model('meta/muse-wonder:floor'),
        model('~google/gemini-hydrogen-latest'),
        model('recursive/flint-latest:free', { pricing: { prompt: '0', completion: '0' } }),
        model('~moonshotai/kimi-pro-latest'),
      ],
      existingIds: new Set(),
      now: NOW,
    });

    expect(result.newEntries.map((e) => e.record.id)).toEqual(['openrouter:openai/gpt-6.3-astra']);
    expect(result.newCount).toBe(1);
  });

  it('deduplicates canonical base and :free sibling, preferring the canonical non-:free endpoint', () => {
    const newerTimestamp = Math.floor(NOW.getTime() / 1000) - DAY;
    const olderTimestamp = Math.floor(NOW.getTime() / 1000) - 2 * DAY;

    const result = ingestOpenRouter({
      models: [
        // Even when :free has a newer timestamp and appears first, canonical non-:free wins.
        model('openai/gpt-6.3-astra:free', {
          created: newerTimestamp,
          pricing: { prompt: '0', completion: '0' },
        }),
        model('openai/gpt-6.3-astra', {
          created: olderTimestamp,
        }),
      ],
      existingIds: new Set(),
      now: NOW,
    });

    expect(result.newCount).toBe(1);
    expect(result.newEntries.map((e) => e.record.id)).toEqual(['openrouter:openai/gpt-6.3-astra']);
  });

  it('keeps a :free endpoint when no canonical non-:free release exists and preserves distinct -free slugs', () => {
    const result = ingestOpenRouter({
      models: [
        model('meta/muse-ember-1.1:free', { pricing: { prompt: '0', completion: '0' } }),
        model('meta/llama'),
        model('meta/llama-free', { pricing: { prompt: '0', completion: '0' } }),
      ],
      existingIds: new Set(),
      now: NOW,
    });

    expect(result.newEntries.map((e) => e.record.id)).toEqual([
      'openrouter:meta/muse-ember-1.1:free',
      'openrouter:meta/llama',
      'openrouter:meta/llama-free',
    ]);
  });
});
