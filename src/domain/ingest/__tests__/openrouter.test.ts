import { describe, expect, it } from 'vitest';
import { classify, isNoteworthy, toModelRecord, type OpenRouterModel } from '../openrouter';

const NOW = new Date('2026-10-21T12:00:00.000Z');
const DAY = 86_400;

function model(overrides: Partial<OpenRouterModel> = {}): OpenRouterModel {
  return {
    id: 'vendor/model',
    name: 'Vendor Model',
    created: Math.floor(NOW.getTime() / 1000) - 3 * DAY,
    context_length: 128_000,
    pricing: { prompt: '0.000002', completion: '0.000008' },
    architecture: { modality: 'text->text', instruct_type: 'Transformer' },
    ...overrides,
  };
}

describe('classify', () => {
  it('detects a reasoning model from the source flag', () => {
    const classification = classify(model({ reasoning: { mandatory: true } }));

    expect(classification.isReasoning).toBe(true);
    expect(classification.categories).toContain('reasoning');
  });

  it('detects a free endpoint', () => {
    const classification = classify(model({ pricing: { prompt: '0', completion: '0' } }));

    expect(classification.isFree).toBe(true);
    expect(classification.inputPer1M).toBe(0);
    expect(classification.outputPer1M).toBe(0);
  });

  it('normalises per-token prices into per-1M prices', () => {
    const classification = classify(model({ pricing: { prompt: '0.0000001', completion: '0.0000002' } }));

    expect(classification.inputPer1M).toBe(0.1);
    expect(classification.outputPer1M).toBe(0.2);
  });

  it('detects multimodal input modalities', () => {
    const classification = classify(
      model({ architecture: { modality: 'text->text', input_modalities: ['text', 'image'] } })
    );

    expect(classification.isMultimodal).toBe(true);
    expect(classification.categories).toContain('multimodal');
  });
});

describe('isNoteworthy', () => {
  it('accepts every release from a known lab namespace', () => {
    // The regression this replaces: a new release whose name contains none of
    // the whitelisted words used to be invisible.
    expect(isNoteworthy(model({ id: 'meta/muse-wonder', name: 'Muse Wonder' }), NOW)).toBe(true);
    expect(isNoteworthy(model({ id: 'x-ai/hollow-summit', name: 'Hollow Summit' }), NOW)).toBe(true);
  });

  it('accepts free endpoints from anywhere', () => {
    expect(isNoteworthy(model({ id: 'someone/free-thing', pricing: { prompt: '0', completion: '0' } }), NOW)).toBe(
      true
    );
  });

  it('accepts a recent unknown release with a large context window', () => {
    expect(isNoteworthy(model({ id: 'someone/new-thing', context_length: 200_000 }), NOW)).toBe(true);
  });

  it('accepts a recent unknown release that declares reasoning', () => {
    expect(
      isNoteworthy(model({ id: 'someone/new-thing', context_length: 8_000, reasoning: { mandatory: true } }), NOW)
    ).toBe(true);
  });

  it('rejects an old unknown release', () => {
    expect(
      isNoteworthy(model({ id: 'someone/old-thing', created: Math.floor(NOW.getTime() / 1000) - 400 * DAY }), NOW)
    ).toBe(false);
  });

  it('rejects a recent unknown release with neither reasoning nor a large context', () => {
    expect(isNoteworthy(model({ id: 'someone/small-thing', context_length: 8_000 }), NOW)).toBe(false);
  });

  it('rejects floating aliases (~* and *-latest, including routing-suffixed variants)', () => {
    expect(isNoteworthy(model({ id: '~google/gemini-hydrogen-latest' }), NOW)).toBe(false);
    expect(
      isNoteworthy(model({ id: 'recursive/flint-latest:free', pricing: { prompt: '0', completion: '0' } }), NOW)
    ).toBe(false);
    expect(
      isNoteworthy(model({ id: '~recursive/flint-latest:free', pricing: { prompt: '0', completion: '0' } }), NOW)
    ).toBe(false);
    expect(isNoteworthy(model({ id: '~moonshotai/kimi-pro-latest' }), NOW)).toBe(false);
    expect(isNoteworthy(model({ id: '~meta/alias-only' }), NOW)).toBe(false);
    expect(isNoteworthy(model({ id: 'openai/gpt-latest' }), NOW)).toBe(false);
  });

  it('rejects explicit non-primary routing variants (:batch, :tee, :extended, :thinking, :nitro, :floor)', () => {
    expect(isNoteworthy(model({ id: 'openai/gpt-6.3-astra:batch' }), NOW)).toBe(false);
    expect(isNoteworthy(model({ id: 'qwen/qwen4-35b-a3b:tee' }), NOW)).toBe(false);
    expect(isNoteworthy(model({ id: 'openai/gpt-6.3-astra:extended' }), NOW)).toBe(false);
    expect(isNoteworthy(model({ id: 'openai/gpt-6.3-astra:thinking' }), NOW)).toBe(false);
    expect(isNoteworthy(model({ id: 'openai/gpt-6.3-astra:nitro' }), NOW)).toBe(false);
    expect(isNoteworthy(model({ id: 'openai/gpt-6.3-astra:floor' }), NOW)).toBe(false);
  });

  it('still accepts legitimate :free endpoints when not a floating alias', () => {
    expect(
      isNoteworthy(model({ id: 'meta/muse-ember-1.1:free', pricing: { prompt: '0', completion: '0' } }), NOW)
    ).toBe(true);
  });
});

describe('toModelRecord', () => {
  it('gives the release a stable identity derived from its source', () => {
    const record = toModelRecord(model({ id: 'meta/muse-wonder' }), NOW);

    expect(record.id).toBe('openrouter:meta/muse-wonder');
    expect(record.source).toBe('openrouter');
    expect(record.sourceId).toBe('meta/muse-wonder');
  });

  it('attributes the release to the lab that published it', () => {
    const record = toModelRecord(model({ id: 'moonshotai/kimi-k3' }), NOW);

    expect(record.creatorId).toBe('moonshot');
  });

  it('records the price as a fact and the free tier as a kind', () => {
    const record = toModelRecord(model({ id: 'x/free', pricing: { prompt: '0', completion: '0' } }), NOW);

    expect(record.pricing.inputPer1M).toBe(0);
    expect(record.pricing.freeTier).toEqual({ kind: 'endpoint', note: 'Free endpoint on OpenRouter' });
  });

  it('leaves the free tier empty for a paid release', () => {
    const record = toModelRecord(model({ id: 'paid/model' }), NOW);

    expect(record.pricing.freeTier).toBeNull();
  });

  it('derives the release date from the source timestamp', () => {
    const created = Math.floor(new Date('2026-07-28T00:00:00.000Z').getTime() / 1000);
    const record = toModelRecord(model({ created }), NOW);

    expect(record.releaseDate).toBe('2026-07-28');
    expect(record.releaseDateFormatted).toBe('Jul 28, 2026');
  });

  it('stamps firstSeenAt from the injected clock', () => {
    const record = toModelRecord(model(), NOW);

    expect(record.firstSeenAt).toBe(NOW.toISOString());
  });

  it('links back to the source', () => {
    const record = toModelRecord(model({ id: 'meta/muse-wonder' }), NOW);

    expect(record.links.openRouter).toBe('https://openrouter.ai/meta/muse-wonder');
  });

  it('does not invent editorial copy', () => {
    const record = toModelRecord(model(), NOW);

    expect(Object.keys(record)).not.toContain('headline');
    expect(Object.keys(record)).not.toContain('strengths');
  });
});

describe('prices', () => {
  const priced = (pricing: OpenRouterModel['pricing']) => classify(model({ pricing }));

  it('does not call a price per request, or a varying one, free', () => {
    const none = { inputPer1M: null, outputPer1M: null, isFree: false };
    expect(priced({ prompt: '0', completion: '0', request: '0.1' })).toMatchObject(none);
    expect(priced({ prompt: '-1', completion: '-1' })).toMatchObject(none);
    expect(priced(undefined)).toMatchObject(none);
  });

  it('calls zero for everything free', () => {
    expect(priced({ prompt: '0', completion: '0' })).toMatchObject({ inputPer1M: 0, outputPer1M: 0, isFree: true });
  });
});
