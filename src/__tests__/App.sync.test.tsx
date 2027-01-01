// @vitest-environment jsdom
import { act } from 'react';
import { createRoot, type Root } from 'react-dom/client';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { ModelEntry } from '../types/model';
import { makeSyncedModel } from '../test/factories';

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const mockSupabase = {
  configured: true,
  modelsResponse: { data: [] as ModelEntry[] | null, error: null as { message: string } | null },
  fromSpy: vi.fn(),
};

vi.mock('../supabaseClient', () => ({
  get isSupabaseConfigured() {
    return mockSupabase.configured;
  },
  supabase: {
    from: (table: string) => {
      mockSupabase.fromSpy(table);
      return {
        select: () => Promise.resolve(table === 'models' ? mockSupabase.modelsResponse : { data: [], error: null }),
      };
    },
    auth: {
      signOut: vi.fn(),
    },
  },
}));

vi.mock('../domain/ingest/fetch', () => ({
  fetchOpenRouterModels: vi.fn().mockResolvedValue([]),
}));

vi.mock('../services/dailySync', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../services/dailySync')>();
  return {
    ...actual,
    runDailySync: vi.fn(actual.runDailySync),
  };
});

vi.mock('../services/session', () => ({
  useSession: () => ({ session: null, role: 'guest', isAdmin: false, loading: false }),
}));

vi.mock('../components/AppNav', () => ({
  AppNav: () => <nav data-testid="app-nav" />,
}));

let latestAllModels: ModelEntry[] = [];

vi.mock('../components/ModelsPage', () => ({
  ModelsPage: ({ allModels, onRunSync }: { allModels: ModelEntry[]; onRunSync: () => void }) => {
    latestAllModels = allModels;
    return (
      <div data-testid="models-page" data-count={allModels.length}>
        <button type="button" onClick={onRunSync}>
          Manual Sync
        </button>
      </div>
    );
  },
}));

vi.mock('../components/CommandPalette', () => ({
  CommandPalette: () => null,
}));

import { App } from '../App';
import { runDailySync } from '../services/dailySync';

const mockedRunDailySync = vi.mocked(runDailySync);

async function flushEffects() {
  await act(async () => {
    await Promise.resolve();
    await Promise.resolve();
  });
}

describe('App catalog startup and fallback sync gating', () => {
  let container: HTMLDivElement;
  let root: Root;
  let originalVisibilityStateDescriptor: PropertyDescriptor | undefined;
  let originalScrollToDescriptor: PropertyDescriptor | undefined;

  beforeEach(() => {
    vi.useFakeTimers();
    localStorage.clear();
    localStorage.setItem('frontier_radar_auto_sync', 'true');
    localStorage.setItem('frontier_radar_auto_sync_interval', '15');

    originalVisibilityStateDescriptor = Object.getOwnPropertyDescriptor(document, 'visibilityState');
    originalScrollToDescriptor = Object.getOwnPropertyDescriptor(window, 'scrollTo');
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {});

    mockSupabase.configured = true;
    mockSupabase.modelsResponse = { data: [], error: null };
    mockSupabase.fromSpy.mockClear();
    mockedRunDailySync.mockClear();
    latestAllModels = [];

    container = document.createElement('div');
    document.body.appendChild(container);
    root = createRoot(container);
  });

  afterEach(async () => {
    await act(async () => {
      root.unmount();
    });
    container.remove();
    vi.restoreAllMocks();
    if (originalVisibilityStateDescriptor) {
      Object.defineProperty(document, 'visibilityState', originalVisibilityStateDescriptor);
    } else {
      delete (document as { visibilityState?: DocumentVisibilityState }).visibilityState;
    }
    if (originalScrollToDescriptor) {
      Object.defineProperty(window, 'scrollTo', originalScrollToDescriptor);
    } else {
      delete (window as { scrollTo?: typeof window.scrollTo }).scrollTo;
    }
    vi.useRealTimers();
    // App prefetches the release sheet and the compare page on a timer. jsdom
    // has no requestIdleCallback, so the 2s fallback fires when a test advances
    // the clock. Wait for those imports: tearing the environment down while
    // ReleaseSheet is still loading `scores/present` is an unhandled error.
    await Promise.all([import('../components/ReleaseSheet'), import('../components/ComparePage')]);
  });

  it('skips automatic runDailySync on mount, timer tick, visibilitychange, and manual refresh when Supabase models returns rows', async () => {
    const remoteModel = makeSyncedModel('synced-remote-gpt-6', {
      benchmarks: {
        gpqaDiamond: {
          value: 86.4,
          source: 'Epoch AI',
          sourceId: 'https://logs.epoch.ai/inspect-viewer/gpqa-123',
          observedAt: '2026-12-08',
          method: 'reported',
          label: 'GPQA Diamond (high)',
        },
      },
    });
    mockSupabase.modelsResponse = { data: [remoteModel], error: null };

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(mockSupabase.fromSpy).toHaveBeenCalledWith('models');
    expect(mockedRunDailySync).not.toHaveBeenCalled();
    expect(latestAllModels.find((m) => m.id === 'synced-remote-gpt-6')?.benchmarks.gpqaDiamond).toEqual(
      remoteModel.benchmarks.gpqaDiamond
    );

    // Visibility change back to visible must not trigger browser runDailySync
    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await flushEffects();
    expect(mockedRunDailySync).not.toHaveBeenCalled();

    // Interval timer tick must not trigger browser runDailySync
    await act(async () => {
      vi.advanceTimersByTime(16 * 60 * 1000);
    });
    await flushEffects();
    expect(mockedRunDailySync).not.toHaveBeenCalled();

    // Manual refresh re-fetches Supabase models instead of calling runDailySync
    const refreshButton = container.querySelector('button');
    expect(refreshButton).not.toBeNull();
    const callsBeforeManual = mockSupabase.fromSpy.mock.calls.filter((c) => c[0] === 'models').length;
    await act(async () => {
      refreshButton?.click();
    });
    await flushEffects();

    const callsAfterManual = mockSupabase.fromSpy.mock.calls.filter((c) => c[0] === 'models').length;
    expect(callsAfterManual).toBe(callsBeforeManual + 1);
    expect(mockedRunDailySync).not.toHaveBeenCalled();
  });

  it('falls back to runDailySync when Supabase returns zero rows or an error', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    mockSupabase.modelsResponse = { data: null, error: { message: 'db unreachable' } };

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(mockSupabase.fromSpy).toHaveBeenCalledWith('models');
    expect(mockedRunDailySync).toHaveBeenCalledTimes(1);
  });

  it('skips querying Supabase models and runs fallback sync on mount, visibilitychange, and timer when Supabase is unconfigured', async () => {
    mockSupabase.configured = false;

    await act(async () => {
      root.render(<App />);
    });
    await flushEffects();

    expect(mockSupabase.fromSpy).not.toHaveBeenCalledWith('models');
    expect(mockedRunDailySync).toHaveBeenCalledTimes(1);

    Object.defineProperty(document, 'visibilityState', {
      configurable: true,
      get: () => 'visible',
    });
    await act(async () => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    await flushEffects();
    expect(mockedRunDailySync).toHaveBeenCalledTimes(2);

    await act(async () => {
      vi.advanceTimersByTime(16 * 60 * 1000);
    });
    await flushEffects();
    expect(mockedRunDailySync).toHaveBeenCalledTimes(3);
  });
});
