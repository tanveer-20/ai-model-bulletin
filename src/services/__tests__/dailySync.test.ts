// @vitest-environment jsdom
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { OpenRouterLiveModel } from '../../types/model';

const SYNCED_CACHE_KEY = 'frontier_radar_synced_models_v3';

const openRouterModel = (id: string, name: string, created = 1790000000): OpenRouterLiveModel => ({
  id,
  name,
  created,
  context_length: 128000,
  pricing: { prompt: '0.000001', completion: '0.000002' },
  description: 'A test endpoint',
  architecture: { modality: 'text->text', instruct_type: 'Transformer' },
});

vi.mock('../liveFeeds', () => ({
  fetchLiveOpenRouterModels: vi.fn(),
  fetchHuggingFaceTrending: vi.fn().mockResolvedValue([]),
}));

vi.mock('../../supabaseClient', () => ({
  supabase: {
    from: () => ({
      select: () => Promise.resolve({ data: [] }),
    }),
  },
}));

import { fetchLiveOpenRouterModels } from '../liveFeeds';
import { runDailySync } from '../dailySync';

const mockedFetch = vi.mocked(fetchLiveOpenRouterModels);

function cachedSyncedModel(id: string) {
  return {
    id,
    name: id,
    creator: 'Test Lab',
    creatorLogoColor: '#000000',
    version: 'Live Sync',
    releaseDate: '2026-01-01',
    releaseDateFormatted: 'Jan 1, 2026',
    predecessor: 'Prior Revision',
    badge: 'Live Synced',
    categories: ['ultra-fast'],
    headline: 'cached',
    summaryPoints: [],
    beatsPredecessor: { highlight: '', keyGains: [], benchmarkDelta: '' },
    competesWithFrontier: { stance: '', vsAnthropic: '', vsOpenAI: '', keyDifferentiator: '' },
    specs: {
      parameters: 'Cloud Routed',
      architecture: 'Transformer',
      contextWindowTokens: 128000,
      contextWindowDisplay: '128k tokens',
      maxOutputTokens: 8192,
      reasoningCapability: 'Standard',
      modality: 'Text, Code',
      license: 'Commercial API',
    },
    pricing: { inputPer1M: 1, outputPer1M: 2, isFreeTier: false, freeTierDetails: '' },
    benchmarks: {},
    strengths: [],
    weaknesses: [],
    bestFor: [],
    links: {},
    isUserAdded: false,
  };
}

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

  it('skips endpoints that are already present in the base catalog', async () => {
    mockedFetch.mockResolvedValue([openRouterModel('vendor/known', 'Known')]);

    const result = await runDailySync(new Set(['synced-vendor-known']));

    expect(result.newCount).toBe(0);
    expect(result.models.map((m) => m.id)).not.toContain('synced-vendor-known');
  });

  it('does not duplicate an endpoint that is already in the synced cache', async () => {
    localStorage.setItem(
      SYNCED_CACHE_KEY,
      JSON.stringify([cachedSyncedModel('synced-vendor-cached')])
    );
    mockedFetch.mockResolvedValue([openRouterModel('vendor/cached', 'Cached')]);

    const result = await runDailySync(new Set<string>());

    const occurrences = result.models.filter((m) => m.id === 'synced-vendor-cached').length;
    expect(occurrences).toBe(1);
  });

  // KNOWN DEFECT — pinned deliberately so the fix is a reviewed diff.
  // Step 2 (data truth) changes this to "only ids absent from every source count as new".
  it('KNOWN DEFECT: reports an already cached endpoint as new on every sync', async () => {
    localStorage.setItem(
      SYNCED_CACHE_KEY,
      JSON.stringify([cachedSyncedModel('synced-vendor-cached')])
    );
    mockedFetch.mockResolvedValue([openRouterModel('vendor/cached', 'Cached')]);

    const result = await runDailySync(new Set<string>());

    expect(result.newCount).toBe(1);
  });

  it('survives a failed upstream fetch without throwing', async () => {
    mockedFetch.mockRejectedValue(new Error('network down'));

    const result = await runDailySync(new Set<string>());

    expect(result.newCount).toBe(0);
    expect(Array.isArray(result.models)).toBe(true);
  });

  // KNOWN DEFECT — pinned deliberately so the fix is a reviewed diff.
  // The bundled snapshot is presented to the user as "live synced" models.
  // Step 2 (data truth) separates bundled snapshot from live-synced provenance.
  it('KNOWN DEFECT: serves the bundled snapshot as live synced models when nothing is cached', async () => {
    localStorage.clear();
    mockedFetch.mockResolvedValue([openRouterModel('vendor/fresh', 'Fresh')]);

    const result = await runDailySync(new Set<string>());

    const bundled = result.models.filter((m) => m.id.startsWith('synced-') && m.id !== 'synced-vendor-fresh');
    expect(bundled.length).toBeGreaterThan(0);
    expect(bundled.every((m) => m.isUserAdded === false)).toBe(true);
  });
});
