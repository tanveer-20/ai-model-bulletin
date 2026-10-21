// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OpenRouterLiveModel } from '../../types/model';

const SYNCED_CACHE_KEY = 'frontier_radar_synced_models_v3';

/**
 * A release from the API.
 *
 * The `created` stamp is relative to the clock rather than a fixed date:
 * the sync only admits a release that is recent, so a fixture pinned to an
 * absolute date quietly stops being admitted when the thirty-day window
 * passes it. (It did, on 2026-10-21.)
 */
const openRouterModel = (
  id: string,
  name: string,
  created = Math.floor(Date.now() / 1000) - 86_400
): OpenRouterLiveModel => ({
  id,
  name,
  created,
  context_length: 128000,
  pricing: { prompt: '0.000001', completion: '0.000002' },
  description: 'A test endpoint',
  architecture: { modality: 'text->text', instruct_type: 'Transformer' },
});

vi.mock('../../domain/ingest/fetch', () => ({
  fetchOpenRouterModels: vi.fn(),
}));

vi.mock('../../supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => Promise.resolve({ data: [] }),
    }),
  },
}));

import { fetchOpenRouterModels } from '../../domain/ingest/fetch';
import { runDailySync } from '../dailySync';
import { makeSyncedModel } from '../../test/factories';

const mockedFetch = vi.mocked(fetchOpenRouterModels);

describe('runDailySync', () => {
  beforeEach(() => {
    localStorage.clear();
    mockedFetch.mockReset();
  });

  it('reports a genuinely new endpoint and stores it in the synced cache', async () => {
    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);

    const result = await runDailySync(new Set<string>());

    expect(result.newCount).toBe(1);
    expect(result.models.map((m) => m.id)).toContain('synced-vendor-fresh');

    const stored = JSON.parse(localStorage.getItem(SYNCED_CACHE_KEY) ?? '[]');
    expect(stored.map((m: { id: string }) => m.id)).toContain('synced-vendor-fresh');
  });

  it('does not report an endpoint that is already tracked as new', async () => {
    // The defect this replaces: the diff was computed against the base
    // catalogue only, so every cached release was announced as new on every
    // sync and the interface said "30 new model drops" on a cold load.
    mockedFetch.mockResolvedValue([openRouterModel('vendor/cached', 'Cached')]);

    const first = await runDailySync(new Set<string>());
    expect(first.newCount).toBe(1);

    const second = await runDailySync(new Set(['openrouter:vendor/cached']));
    expect(second.newCount).toBe(0);
  });

  it('refreshes an endpoint it already tracks instead of duplicating it', async () => {
    localStorage.setItem(
      SYNCED_CACHE_KEY,
      JSON.stringify([makeSyncedModel('synced-vendor-cached')])
    );
    mockedFetch.mockResolvedValue([openRouterModel('vendor/cached', 'Cached')]);

    const result = await runDailySync(new Set<string>());

    const occurrences = result.models.filter((m) => m.id === 'synced-vendor-cached').length;
    expect(occurrences).toBe(1);
  });

  it('gives a tracked release a stable identity', async () => {
    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);

    const result = await runDailySync(new Set<string>());

    expect(result.models[0].stableId).toBe('openrouter:vendor/fresh');
  });

  it('leaves an unsourced benchmark unknown rather than inventing one', async () => {
    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);

    const result = await runDailySync(new Set<string>());

    expect(result.models[0].benchmarks.sweBench).toBeUndefined();
    expect(result.models[0].benchmarks.chatbotArenaElo).toBeUndefined();
  });

  it('files a release under the lab that published it', async () => {
    mockedFetch.mockResolvedValue([openRouterModel('meta/muse-wonder', 'Muse Wonder')]);

    const result = await runDailySync(new Set<string>());

    expect(result.models[0].creator).toBe('Meta AI');
  });

  it('survives a failed upstream fetch without throwing', async () => {
    mockedFetch.mockRejectedValue(new Error('network down'));

    const result = await runDailySync(new Set<string>());

    expect(result.newCount).toBe(0);
    expect(Array.isArray(result.models)).toBe(true);
  });

  it('serves the committed snapshot as cached, not as a live reading', async () => {
    localStorage.clear();
    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);

    const result = await runDailySync(new Set<string>());

    const cached = result.models.filter((model) => model.origin === 'cached');
    expect(cached.length).toBeGreaterThan(0);
  });

  it('marks a release it just read as live', async () => {
    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);

    const result = await runDailySync(new Set<string>());

    const fresh = result.models.find((model) => model.id === 'synced-vendor-fresh');
    expect(fresh?.origin).toBe('live');
  });
});
