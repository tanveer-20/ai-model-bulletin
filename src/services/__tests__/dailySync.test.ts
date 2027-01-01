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

const mockSupabaseState = {
  configured: true,
  externalRows: [] as unknown[],
};

const mockFrom = vi.fn((_table: string) => ({
  select: vi.fn(() => Promise.resolve({ data: mockSupabaseState.externalRows })),
}));

vi.mock('../../domain/ingest/fetch', () => ({
  fetchOpenRouterModels: vi.fn(),
}));

vi.mock('../../supabaseClient', () => ({
  get isSupabaseConfigured() {
    return mockSupabaseState.configured;
  },
  supabase: {
    from: (table: string) => mockFrom(table),
  },
}));

import { fetchOpenRouterModels } from '../../domain/ingest/fetch';
import { getLastSyncTime, loadSavedSyncedModels, resolveCatalogSync, runDailySync } from '../dailySync';
import { composeCatalog } from '../../domain/catalog/compose';
import { makeSyncedModel } from '../../test/factories';

const mockedFetch = vi.mocked(fetchOpenRouterModels);

describe('runDailySync', () => {
  beforeEach(() => {
    localStorage.clear();
    mockedFetch.mockReset();
    mockFrom.mockClear();
    mockSupabaseState.configured = true;
    mockSupabaseState.externalRows = [];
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
    localStorage.setItem(SYNCED_CACHE_KEY, JSON.stringify([makeSyncedModel('synced-vendor-cached')]));
    mockedFetch.mockResolvedValue([openRouterModel('vendor/cached', 'Cached')]);

    const result = await runDailySync(new Set<string>());

    const occurrences = result.models.filter((m) => m.id === 'synced-vendor-cached').length;
    expect(occurrences).toBe(1);
  });

  it('drops a cached non-primary routing tier that ingest no longer admits', async () => {
    // A cache written before ingest rejected ":batch" kept the batch tier
    // forever: no fresh reading ever replaced it, so it was always retained,
    // and it rendered as a second row under the same display name.
    localStorage.setItem(
      SYNCED_CACHE_KEY,
      JSON.stringify([
        makeSyncedModel('synced-openai-gpt-x', { name: 'OpenAI: GPT-X', stableId: 'openrouter:openai/gpt-x' }),
        makeSyncedModel('synced-openai-gpt-x-batch', {
          name: 'OpenAI: GPT-X (batch)',
          stableId: 'openrouter:openai/gpt-x:batch',
        }),
        makeSyncedModel('synced-legacy-batch', { name: 'Legacy: Old Model (batch)' }),
      ])
    );

    const saved = loadSavedSyncedModels().map((m) => m.id);
    expect(saved).toContain('synced-openai-gpt-x');
    expect(saved).not.toContain('synced-openai-gpt-x-batch');
    expect(saved).not.toContain('synced-legacy-batch');

    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);
    const result = await runDailySync(new Set<string>());
    const stored = JSON.parse(localStorage.getItem(SYNCED_CACHE_KEY) ?? '[]');
    for (const list of [result.models, stored]) {
      expect(list.map((m: { id: string }) => m.id)).not.toContain('synced-openai-gpt-x-batch');
      expect(list.map((m: { id: string }) => m.id)).not.toContain('synced-legacy-batch');
    }
  });

  it('keeps one entry when a cached ":free" sibling meets the canonical endpoint', async () => {
    localStorage.setItem(
      SYNCED_CACHE_KEY,
      JSON.stringify([
        makeSyncedModel('synced-minimax-m3-free', {
          name: 'MiniMax: M3 (free)',
          stableId: 'openrouter:minimax/m3:free',
        }),
      ])
    );
    mockedFetch.mockResolvedValue([openRouterModel('minimax/m3', 'MiniMax: M3')]);

    const result = await runDailySync(new Set<string>());

    const m3 = result.models.filter((m) => m.stableId?.startsWith('openrouter:minimax/m3'));
    expect(m3.map((m) => m.stableId)).toEqual(['openrouter:minimax/m3']);
  });

  it('keeps a cached reading when the refresh could not read benchmarks', async () => {
    // The defect this replaces: with external_benchmarks unreachable, a sync
    // that still reached OpenRouter rebuilt the release without readings and
    // replaced the cached entry wholesale, so a published GPQA turned into "—".
    mockSupabaseState.externalRows = [];
    localStorage.setItem(
      SYNCED_CACHE_KEY,
      JSON.stringify([
        makeSyncedModel('synced-qwen-qwen4', {
          name: 'Qwen: Qwen4',
          stableId: 'openrouter:qwen/qwen4',
          benchmarks: { gpqaDiamond: { value: 88, source: 'epoch-ai' } },
        }),
      ])
    );
    mockedFetch.mockResolvedValue([openRouterModel('qwen/qwen4', 'Qwen: Qwen4')]);

    const result = await runDailySync(new Set<string>());

    const qwen = result.models.find((m) => m.stableId === 'openrouter:qwen/qwen4');
    expect(qwen?.origin).toBe('live');
    expect(qwen?.benchmarks.gpqaDiamond).toEqual(expect.objectContaining({ value: 88, source: 'epoch-ai' }));
    const stored = JSON.parse(localStorage.getItem(SYNCED_CACHE_KEY) ?? '[]');
    expect(stored.find((m: { stableId?: string }) => m.stableId === 'openrouter:qwen/qwen4').benchmarks.gpqaDiamond.value).toBe(88);
  });

  it('lets a fresh reading replace the cached one', async () => {
    mockSupabaseState.externalRows = [{ model_id: 'qwen/qwen4', gpqaDiamond: 90 }];
    localStorage.setItem(
      SYNCED_CACHE_KEY,
      JSON.stringify([
        makeSyncedModel('synced-qwen-qwen4', {
          stableId: 'openrouter:qwen/qwen4',
          benchmarks: { gpqaDiamond: { value: 88, source: 'epoch-ai' } },
        }),
      ])
    );
    mockedFetch.mockResolvedValue([openRouterModel('qwen/qwen4', 'Qwen: Qwen4')]);

    const result = await runDailySync(new Set<string>());

    const qwen = result.models.find((m) => m.stableId === 'openrouter:qwen/qwen4');
    expect(qwen?.benchmarks.gpqaDiamond?.value).toBe(90);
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

  it('maps external_benchmarks provenance through observationsFromRow, loadSavedSyncedModels, and composeCatalog', async () => {
    mockedFetch.mockResolvedValue([openRouterModel('openai/gpt-6.2-astra', 'GPT-6.2 Astra')]);
    mockSupabaseState.externalRows = [
      {
        model_id: 'openai/gpt-6.2-astra',
        gpqaDiamond: 86.4,
        sweBench: 78.7,
        chatbotArenaElo: 1512,
        provenance: {
          gpqaDiamond: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/inspect-viewer/gpqa-123',
            observedAt: '2026-12-08',
            method: 'reported',
            label: 'GPQA Diamond (high)',
          },
          sweBench: {
            source: 'swe-bench',
            sourceId: 'https://www.swebench.com/logs/gpt-6-2',
            observedAt: '2026-12-09',
            method: 'reported',
            label: 'SWE-bench Verified (high)',
          },
          chatbotArenaElo: {
            source: 'lmarena',
            sourceId: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset?rank=2',
            observedAt: '2026-11-22',
            method: 'reported',
            label: 'Chatbot Arena Elo (Style Control)',
          },
        },
        updated_at: '2026-12-12T00:00:00.000Z',
      },
    ];

    const result = await runDailySync(new Set<string>());
    const liveEntry = result.models.find((m) => m.id === 'synced-openai-gpt-6-2-astra');

    expect(liveEntry?.benchmarks.gpqaDiamond).toEqual({
      value: 86.4,
      source: 'Epoch AI',
      sourceId: 'https://logs.epoch.ai/inspect-viewer/gpqa-123',
      observedAt: '2026-12-08',
      method: 'reported',
      label: 'GPQA Diamond (high)',
    });
    expect(liveEntry?.benchmarks.sweBench).toEqual({
      value: 78.7,
      source: 'SWE-bench',
      sourceId: 'https://www.swebench.com/logs/gpt-6-2',
      observedAt: '2026-12-09',
      method: 'reported',
      label: 'SWE-bench Verified (high)',
    });
    expect(liveEntry?.benchmarks.chatbotArenaElo).toEqual({
      value: 1512,
      source: 'LMArena',
      sourceId: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset?rank=2',
      observedAt: '2026-11-22',
      method: 'reported',
      label: 'Chatbot Arena Elo (Style Control)',
    });

    const reloaded = loadSavedSyncedModels().find((m) => m.id === 'synced-openai-gpt-6-2-astra');
    expect(reloaded?.origin).toBe('cached');
    expect(reloaded?.benchmarks.gpqaDiamond).toEqual(liveEntry?.benchmarks.gpqaDiamond);

    const composed = composeCatalog({ synced: loadSavedSyncedModels() }).find(
      (m) => m.id === 'synced-openai-gpt-6-2-astra'
    );
    expect(composed?.benchmarks.sweBench).toEqual(liveEntry?.benchmarks.sweBench);
  });

  it('skips querying Supabase external_benchmarks when Supabase is not configured', async () => {
    mockSupabaseState.configured = false;
    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);

    const result = await runDailySync(new Set<string>());

    expect(mockFrom).not.toHaveBeenCalled();
    expect(result.newCount).toBe(1);
  });
});

describe('resolveCatalogSync', () => {
  it('marks state ready and skips fallback sync when Supabase returns models', async () => {
    const remoteModel = makeSyncedModel('synced-remote-1', {
      benchmarks: {
        gpqaDiamond: {
          value: 87.2,
          source: 'Epoch AI',
          sourceId: 'https://logs.epoch.ai/inspect-viewer/remote-1',
          observedAt: '2026-12-08',
          method: 'reported',
          label: 'GPQA Diamond (high)',
        },
      },
    });
    const fetchRemoteModels = vi.fn().mockResolvedValue({ data: [remoteModel], error: null });
    const runFallbackSync = vi.fn();

    const resolution = await resolveCatalogSync({
      isSupabaseConfigured: true,
      fetchRemoteModels,
      runFallbackSync,
    });

    expect(fetchRemoteModels).toHaveBeenCalledTimes(1);
    expect(runFallbackSync).not.toHaveBeenCalled();
    expect(resolution.remoteState).toBe('ready');
    expect(resolution.remoteModels).toEqual([
      expect.objectContaining({
        id: remoteModel.id,
        origin: 'cached',
        benchmarks: remoteModel.benchmarks,
      }),
    ]);
    expect(resolution.fallbackResult).toBeNull();
  });

  it('restores curated provenance and synced identity on rows read back from the database', async () => {
    const storedCurated = {
      ...makeSyncedModel('gpt-5-6-sol', {
        name: 'GPT-5.6 Sol',
        creator: 'OpenAI',
        benchmarks: { sweBench: 64.6, gpqaDiamond: 94.6 },
      }),
    };
    const storedPaid = makeSyncedModel('synced-openai-gpt-x', {
      name: 'OpenAI: GPT-X',
      links: { openRouter: 'https://openrouter.ai/openai/gpt-x' },
    });
    const storedFree = makeSyncedModel('synced-openai-gpt-x-free', {
      name: 'OpenAI: GPT-X (free)',
      links: { openRouter: 'https://openrouter.ai/openai/gpt-x:free' },
      pricing: { inputPer1M: 0, outputPer1M: 0, isFreeTier: true, freeTierDetails: 'Free endpoint' },
    });
    delete storedPaid.stableId;
    delete storedPaid.origin;
    delete storedFree.stableId;
    delete storedFree.origin;

    const fetchRemoteModels = vi.fn().mockResolvedValue({
      data: [storedCurated, storedPaid, storedFree],
      error: null,
    });

    const resolution = await resolveCatalogSync({
      isSupabaseConfigured: true,
      fetchRemoteModels,
      runFallbackSync: vi.fn(),
    });

    const sol = resolution.remoteModels.find((model) => model.id === 'gpt-5-6-sol');
    expect(sol?.benchmarks.sweBench).toEqual(
      expect.objectContaining({ value: 64.6, label: 'SWE-bench Pro', source: 'OpenAI' })
    );

    expect(resolution.remoteModels.map((model) => model.id)).toEqual(['gpt-5-6-sol', 'synced-openai-gpt-x']);
    const paid = resolution.remoteModels.find((model) => model.id === 'synced-openai-gpt-x');
    expect(paid?.stableId).toBe('openrouter:openai/gpt-x');
    expect(paid?.origin).toBe('cached');
  });

  it('falls back to runFallbackSync when Supabase returns zero rows', async () => {
    const fallbackModel = makeSyncedModel('synced-fallback-1');
    const fetchRemoteModels = vi.fn().mockResolvedValue({ data: [], error: null });
    const runFallbackSync = vi.fn().mockResolvedValue({ newCount: 1, models: [fallbackModel] });

    const resolution = await resolveCatalogSync({
      isSupabaseConfigured: true,
      fetchRemoteModels,
      runFallbackSync,
    });

    expect(fetchRemoteModels).toHaveBeenCalledTimes(1);
    expect(runFallbackSync).toHaveBeenCalledTimes(1);
    expect(resolution.remoteState).toBe('fallback');
    expect(resolution.remoteModels).toEqual([]);
    expect(resolution.fallbackResult).toEqual({ newCount: 1, models: [fallbackModel] });
  });

  it('falls back to runFallbackSync when Supabase returns an error or rejects', async () => {
    const fallbackModel = makeSyncedModel('synced-fallback-err');
    const fetchRemoteModels = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: { message: 'timeout' } })
      .mockRejectedValueOnce(new Error('network error'));
    const runFallbackSync = vi.fn().mockResolvedValue({ newCount: 0, models: [fallbackModel] });

    const fromError = await resolveCatalogSync({
      isSupabaseConfigured: true,
      fetchRemoteModels,
      runFallbackSync,
    });
    expect(fromError.remoteState).toBe('fallback');
    expect(fromError.remoteError).toBe('timeout');
    expect(fromError.fallbackResult).toEqual({ newCount: 0, models: [fallbackModel] });

    const fromReject = await resolveCatalogSync({
      isSupabaseConfigured: true,
      fetchRemoteModels,
      runFallbackSync,
    });
    expect(fromReject.remoteState).toBe('fallback');
    expect(fromReject.remoteError).toBe('network error');
    expect(runFallbackSync).toHaveBeenCalledTimes(2);
  });

  it('skips querying Supabase and runs fallback sync when Supabase is unconfigured', async () => {
    const fallbackModel = makeSyncedModel('synced-offline-1');
    const fetchRemoteModels = vi.fn();
    const runFallbackSync = vi.fn().mockResolvedValue({ newCount: 0, models: [fallbackModel] });

    const resolution = await resolveCatalogSync({
      isSupabaseConfigured: false,
      fetchRemoteModels,
      runFallbackSync,
    });

    expect(fetchRemoteModels).not.toHaveBeenCalled();
    expect(runFallbackSync).toHaveBeenCalledTimes(1);
    expect(resolution.remoteState).toBe('fallback');
    expect(resolution.remoteModels).toEqual([]);
    expect(resolution.fallbackResult).toEqual({ newCount: 0, models: [fallbackModel] });
  });
});

describe('getLastSyncTime', () => {
  it('reports no time when the catalogue has never been read', () => {
    localStorage.clear();
    expect(getLastSyncTime()).toBe('');
  });
});
