import { describe, expect, it } from 'vitest';
import { buildSnapshot } from '../snapshot';
import type { OpenRouterModel } from '../openrouter';

const NOW = new Date('2026-10-21T12:00:00.000Z');

function model(id: string, overrides: Partial<OpenRouterModel> = {}): OpenRouterModel {
  return {
    id,
    name: id.split('/').pop() ?? id,
    created: Math.floor(NOW.getTime() / 1000) - 86_400,
    context_length: 128_000,
    pricing: { prompt: '0.000002', completion: '0.000008' },
    architecture: { modality: 'text->text', instruct_type: 'Transformer' },
    ...overrides,
  };
}

describe('buildSnapshot', () => {
  it('contains only releases the pipeline admitted', () => {
    const snapshot = buildSnapshot({
      models: [model('meta/muse-wonder'), model('meta/second')],
      now: NOW,
      limit: 30,
    });

    expect(snapshot.map((entry) => entry.id)).toEqual(['synced-meta-muse-wonder', 'synced-meta-second']);
  });

  it('never contains a benchmark that was not measured', () => {
    const snapshot = buildSnapshot({ models: [model('meta/muse-wonder')], now: NOW });

    const entry = snapshot[0];
    expect(entry.benchmarks.sweBench).toBeUndefined();
    expect(entry.benchmarks.chatbotArenaElo).toBeUndefined();
    expect(entry.benchmarks.tokensPerSecond).toBeUndefined();
  });

  it('carries measured benchmarks through with their source', () => {
    const snapshot = buildSnapshot({
      models: [model('meta/muse-wonder')],
      benchmarkRows: [{ model_id: 'meta/muse-wonder', sweBench: 83.4 }],
      now: NOW,
    });

    // The reading keeps its source and the moment it was observed; only the
    // number is ever shown.
    const reading = snapshot[0].benchmarks.sweBench;
    expect(reading?.value).toBe(83.4);
    expect(reading?.source).toBeTruthy();
    expect(reading?.observedAt).toBe(NOW.toISOString());
  });

  it('attributes each release to the lab that published it', () => {
    const snapshot = buildSnapshot({
      models: [model('meta/muse-wonder'), model('moonshotai/kimi-k3')],
      now: NOW,
    });

    expect(snapshot.find((entry) => entry.id.includes('muse-wonder'))?.creator).toBe('Meta AI');
    expect(snapshot.find((entry) => entry.id.includes('kimi-k3'))?.creator).toBe('Moonshot AI');
  });

  it('gives every release a stable identity', () => {
    const snapshot = buildSnapshot({ models: [model('meta/muse-wonder')], now: NOW });

    expect(snapshot[0].stableId).toBe('openrouter:meta/muse-wonder');
  });

  it('respects the admission limit', () => {
    const models = Array.from({ length: 5 }, (_, index) => model(`meta/model-${index}`));

    const snapshot = buildSnapshot({ models, now: NOW, limit: 2 });

    expect(snapshot).toHaveLength(2);
  });

  it('does not invent editorial copy for a machine-ingested release', () => {
    const snapshot = buildSnapshot({ models: [model('meta/muse-wonder')], now: NOW });

    expect(snapshot[0].strengths).toEqual([]);
    expect(snapshot[0].weaknesses).toEqual([]);
    expect(snapshot[0].bestFor).toEqual([]);
  });
});
