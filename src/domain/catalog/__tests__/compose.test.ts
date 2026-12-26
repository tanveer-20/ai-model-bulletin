import { describe, expect, it } from 'vitest';
import { composeCatalog } from '../compose';
import { makeModel as model } from '../../../test/factories';
import type { ModelEntry } from '../../../types/model';

const NOW = new Date('2026-10-21T12:00:00.000Z');
const ids = (models: ModelEntry[]) => models.map((m) => m.id);

describe('composeCatalog', () => {
  it('returns the bundled catalog when no other source has entries', () => {
    const result = composeCatalog({
      bundled: [model('bundled-a'), model('bundled-b')],
      now: NOW,
    });

    expect(ids(result)).toEqual(['bundled-a', 'bundled-b']);
  });

  it('keeps the bundled catalog when the remote catalogue also has rows', () => {
    // The defect this replaces: the bundled catalogue was dropped whenever
    // the remote catalogue returned anything at all, so a partially seeded
    // database emptied the app.
    const result = composeCatalog({
      remote: [model('remote-only')],
      bundled: [model('bundled-a'), model('bundled-b')],
      now: NOW,
    });

    expect(ids(result)).toEqual(['bundled-a', 'bundled-b', 'remote-only']);
  });

  it('lets remote models override a bundled model with the same id', () => {
    const result = composeCatalog({
      remote: [model('shared', { name: 'Remote version' })],
      bundled: [model('shared', { name: 'Bundled version' })],
      now: NOW,
    });

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Remote version');
  });

  it('lets a custom model override everything else with the same id', () => {
    const result = composeCatalog({
      custom: [model('shared', { name: 'My version' })],
      remote: [model('shared', { name: 'Remote version' })],
      synced: [model('shared', { name: 'Synced version' })],
      bundled: [model('shared', { name: 'Bundled version' })],
      now: NOW,
    });

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('My version');
  });

  it('keeps entries from every source that has a distinct id', () => {
    const result = composeCatalog({
      custom: [model('custom-only')],
      remote: [model('remote-only')],
      synced: [model('synced-only')],
      bundled: [model('bundled-only')],
      now: NOW,
    });

    expect(ids(result).sort()).toEqual(['bundled-only', 'custom-only', 'remote-only', 'synced-only'].sort());
  });

  it('returns an empty catalog when no source has entries', () => {
    expect(composeCatalog({ now: NOW })).toEqual([]);
  });

  it('marks a release as new for 30 days after it shipped', () => {
    const recent = model('recent', { releaseDate: '2026-10-05' });
    const old = model('old', { releaseDate: '2026-06-01' });

    const result = composeCatalog({ custom: [recent, old], now: NOW });

    expect(result.find((m) => m.id === 'recent')?.isNew).toBe(true);
    expect(result.find((m) => m.id === 'old')?.isNew).toBe(false);
  });

  it('overrides a hand-set "new" flag that the release date contradicts', () => {
    const stale = model('stale', { releaseDate: '2026-01-01', isNew: true });

    const result = composeCatalog({ custom: [stale], now: NOW });

    expect(result[0].isNew).toBe(false);
  });

  it('serves every entry under its readable name and canonical lab', () => {
    // Views that printed `model.name` showed "OpenAI: GPT-6.1 Terra (batch)";
    // a curated "Meta" sat beside a synced "Meta AI" in the creator filter;
    // "Qwen: …" kept its vendor line because Qwen was not a known alias.
    const result = composeCatalog({
      bundled: [model('llama', { name: 'Llama 5', creator: 'Meta' })],
      synced: [
        model('synced-terra', { name: 'OpenAI: GPT-6.1 Terra (batch)', creator: 'OpenAI' }),
        model('synced-qwen', { name: 'Qwen: Qwen4 35B A3B', creator: 'Alibaba Cloud' }),
        model('synced-odd', { name: 'Acme: Widget', creator: 'Unregistered Lab' }),
      ],
      now: NOW,
    });

    const byId = Object.fromEntries(result.map((m) => [m.id, m]));
    expect(byId.llama.creator).toBe('Meta AI');
    expect(byId['synced-terra'].name).toBe('GPT-6.1 Terra');
    expect(byId['synced-qwen'].name).toBe('Qwen4 35B A3B');
    expect(byId['synced-odd']).toEqual(expect.objectContaining({ name: 'Acme: Widget', creator: 'Unregistered Lab' }));
  });

  it('recovers the lab from the vendor line of an entry filed under Open Community', () => {
    // Caches written before stable ids filed every unfamiliar namespace as
    // "Open Community", and with no stable id the label could not be healed.
    const result = composeCatalog({
      synced: [
        model('synced-nemotron', { name: 'NVIDIA: Nemotron 3 Super', creator: 'Open Community' }),
        model('synced-grok', { name: 'SpaceXAI: Grok 4.7', creator: 'xAI' }),
        model('synced-laguna', { name: 'Poolside: Laguna S 2.1', creator: 'Open Community' }),
        model('synced-plain', { name: 'Amazon Ergo', creator: 'Open Community' }),
      ],
      now: NOW,
    });

    const byId = Object.fromEntries(result.map((m) => [m.id, m]));
    expect(byId['synced-nemotron']).toEqual(expect.objectContaining({ name: 'Nemotron 3 Super', creator: 'NVIDIA' }));
    expect(byId['synced-grok']).toEqual(expect.objectContaining({ name: 'Grok 4.7', creator: 'xAI' }));
    expect(byId['synced-laguna']).toEqual(expect.objectContaining({ name: 'Laguna S 2.1', creator: 'Poolside' }));
    expect(byId['synced-plain']).toEqual(expect.objectContaining({ name: 'Amazon Ergo', creator: 'Open Community' }));
  });

  it('folds a synced copy of a curated release into the curated entry', () => {
    // The defect this replaces: a synced endpoint has its own id
    // ("synced-google-gemini-3-7-flash"), so a release the catalogue already
    // curates ("gemini-3-7-flash") was listed twice.
    const result = composeCatalog({
      bundled: [model('gemini-3-7-flash', { name: 'Gemini 3.7 Flash', creator: 'Google' })],
      synced: [
        model('synced-google-gemini-3-7-flash', {
          name: 'Google: Gemini 3.7 Flash',
          creator: 'Google',
          benchmarks: { sweBench: 61 },
        }),
        model('synced-google-gemini-3-7-flash-lite', { name: 'Google: Gemini 3.7 Flash Lite', creator: 'Google' }),
      ],
      now: NOW,
    });

    expect(ids(result)).toEqual(['gemini-3-7-flash', 'synced-google-gemini-3-7-flash-lite']);
    const curated = result.find((m) => m.id === 'gemini-3-7-flash');
    expect(curated?.name).toBe('Gemini 3.7 Flash');
    expect(curated?.benchmarks.sweBench).toEqual(expect.objectContaining({ value: 61 }));
  });

  describe('a synced copy of a curated release that arrives from the server', () => {
    // Server rows have no stable id. Only the OpenRouter link says which
    // release they are, as with Kimi K3, whose curated name carries a note.
    const kimi = model('kimi-k3', { name: 'Kimi K3 (Open Weight 2.8T)', creator: 'Moonshot AI' });
    const kimiCopy = model('synced-moonshotai-kimi-k3', {
      name: 'MoonshotAI: Kimi K3',
      creator: 'Moonshot AI',
      links: { openRouter: 'https://openrouter.ai/moonshotai/kimi-k3' },
      benchmarks: { sweBench: 70 },
    });

    it('is listed once, under the curated entry, with its reading', () => {
      const result = composeCatalog({ bundled: [kimi], remote: [kimi, kimiCopy], now: NOW });

      expect(ids(result)).toEqual(['kimi-k3']);
      expect(result[0].name).toBe(composeCatalog({ bundled: [kimi], now: NOW })[0].name);
      expect(result[0].benchmarks.sweBench).toEqual(expect.objectContaining({ value: 70 }));
    });

    it('gives its reading precedence over the older one in the committed snapshot', () => {
      const result = composeCatalog({
        bundled: [kimi],
        synced: [model(kimiCopy.id, { ...kimiCopy, benchmarks: { sweBench: 60 } })],
        remote: [kimi, kimiCopy],
        now: NOW,
      });

      expect(ids(result)).toEqual(['kimi-k3']);
      expect(result[0].benchmarks.sweBench).toEqual(expect.objectContaining({ value: 70 }));
    });

    it('does not swallow a sibling release', () => {
      const sibling = model('synced-moonshotai-kimi-k3-2-flash', {
        name: 'MoonshotAI: Kimi K3.2 Flash',
        creator: 'Moonshot AI',
        links: { openRouter: 'https://openrouter.ai/moonshotai/kimi-k3.2-flash' },
      });
      const result = composeCatalog({ bundled: [kimi], remote: [kimiCopy, sibling], now: NOW });

      expect(ids(result)).toEqual(['kimi-k3', 'synced-moonshotai-kimi-k3-2-flash']);
    });
  });

  it('carries a sourced reading when a copy of the release cannot read its own', () => {
    // The defect this replaces: a cache written before the readings carried
    // their own numbers overwrote the bundled release wholesale, so a
    // verified figure vanished into a cache that printed `undefined%`.
    const result = composeCatalog({
      bundled: [model('deepseek-r1', { benchmarks: { sweBench: 42.4 } })],
      synced: [model('deepseek-r1', { benchmarks: {} })],
      now: NOW,
    });

    const entry = result.find((m) => m.id === 'deepseek-r1');
    expect(entry?.creator).toBe(model('deepseek-r1').creator);
    expect(entry?.benchmarks.sweBench).toEqual(expect.objectContaining({ value: 42.4 }));
  });

  it('carries a bare-number reading from below and settles it to a reading', () => {
    // A layer that writes the old bare-number shape (a user-added model)
    // still shows its figure, without pretending anyone published it.
    const result = composeCatalog({
      synced: [model('user-model', { benchmarks: { sweBench: { source: 'DeepSeek' } as never } })],
      bundled: [{ ...model('user-model'), benchmarks: { sweBench: 88 } } as unknown as ModelEntry],
      now: NOW,
    });

    const entry = result.find((m) => m.id === 'user-model');
    expect(entry?.benchmarks.sweBench).toEqual({ value: 88 });
  });

  it('lets the winning entry keep its readable reading over a buried one', () => {
    const result = composeCatalog({
      bundled: [model('shared', { benchmarks: { sweBench: 42.4 } })],
      remote: [model('shared', { benchmarks: { sweBench: 51.0 } })],
      now: NOW,
    });

    expect(result.find((m) => m.id === 'shared')?.benchmarks.sweBench).toEqual(expect.objectContaining({ value: 51 }));
  });

  it('carries nothing from a buried release that also cannot read the key', () => {
    const result = composeCatalog({
      bundled: [model('x', { benchmarks: { sweBench: { source: 'DeepSeek' } as never } })],
      synced: [model('x', { benchmarks: { math500: 88 } })],
      now: NOW,
    });

    const entry = result.find((m) => m.id === 'x');
    expect(entry?.benchmarks.sweBench).toBeUndefined();
    expect(entry?.benchmarks.math500).toEqual(expect.objectContaining({ value: 88 }));
  });

  it('folds a synced copy into the curated release whose name carries a note', () => {
    const curated = model('kimi-k3', { name: 'Kimi K3 (Open Weight 2.8T)', creator: 'Moonshot AI' });
    const synced = model('synced-moonshotai-kimi-k3', {
      name: 'MoonshotAI: Kimi K3',
      creator: 'Moonshot AI',
      stableId: 'openrouter:moonshotai/kimi-k3',
    });
    expect(ids(composeCatalog({ bundled: [curated], synced: [synced], now: NOW }))).toEqual(['kimi-k3']);
  });
});
