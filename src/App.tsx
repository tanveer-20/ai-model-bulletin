import { useState, useEffect, useMemo, useCallback, useRef, lazy, Suspense } from 'react';
import { isSupabaseConfigured, supabase } from './supabaseClient';
import type { ModelEntry, UserPersonalData } from './types/model';
import { loadUserData, saveUserData } from './services/storage';
import {
  loadSavedSyncedModels,
  resolveCatalogSync,
  runDailySync,
  getLastSyncTime,
  type RemoteCatalogState,
} from './services/dailySync';
import { Radio } from 'lucide-react';
import { useSession } from './services/session';
import { carryLogo } from './services/motion';
import { useRoute, type AppPage } from './services/router';
import { INITIAL_MODELS } from './data/modelsData';
import { composeCatalog } from './domain/catalog/compose';
import { withCuratedProvenance } from './domain/catalog/curated';
import { attachScores } from './domain/scores/attach';
import type { ScoreFile } from './domain/scores/types';
import scores from './data/scores.json';
import { AppNav } from './components/AppNav';
import { Toast } from './components/Toast';
import { ModelsPage } from './components/ModelsPage';
import { CommandPalette } from './components/CommandPalette';

/**
 * Everything the reader does not arrive on is fetched when they arrive on it.
 *
 * The radar is the landing route and stays in the first bundle. The feed,
 * the comparison, the live wire, the settings and the release sheet are each
 * their own chunk, and the hundred and forty-six articles behind the feed
 * are fetched when the feed opens.
 */
const KnowledgeFeed = lazy(() => import('./components/KnowledgeFeed').then((m) => ({ default: m.KnowledgeFeed })));
type SheetComponent = typeof import('./components/ReleaseSheet').ReleaseSheet;
let loadedSheet: SheetComponent | null = null;
const loadReleaseSheet = () =>
  import('./components/ReleaseSheet').then((m) => {
    loadedSheet = m.ReleaseSheet;
    return m;
  });
const loadComparePage = () => import('./components/ComparePage');
const LazyReleaseSheet = lazy(() => loadReleaseSheet().then((m) => ({ default: m.ReleaseSheet })));

/**
 * A lazy component suspends once even when its chunk is already here, and the
 * logo's transition would have no sheet to land on. A loaded sheet is used
 * directly, and the choice holds for as long as the sheet is open.
 */
const ReleaseSheet: React.FC<React.ComponentProps<SheetComponent>> = (props) => {
  const [Sheet] = useState<React.ElementType>(() => loadedSheet ?? LazyReleaseSheet);
  return <Sheet {...props} />;
};
const ComparePage = lazy(() => loadComparePage().then((m) => ({ default: m.ComparePage })));

/**
 * The Radar's two next steps are a model's details and the comparison. Their
 * chunks are fetched once the browser is idle, so the first click does not
 * wait on a cold download.
 * The Feed is left out on purpose: its pool is the largest thing shipped.
 */
function prefetchNextSteps(): () => void {
  const run = () => {
    void loadReleaseSheet();
    void loadComparePage();
  };
  if (typeof window.requestIdleCallback === 'function') {
    const handle = window.requestIdleCallback(run, { timeout: 4000 });
    return () => window.cancelIdleCallback(handle);
  }
  const timer = window.setTimeout(run, 2000);
  return () => window.clearTimeout(timer);
}
const LiveWireFeed = lazy(() => import('./components/LiveWireFeed').then((m) => ({ default: m.LiveWireFeed })));
const SettingsPage = lazy(() => import('./components/SettingsPage').then((m) => ({ default: m.SettingsPage })));
const AddCustomModelModal = lazy(() =>
  import('./components/AddCustomModelModal').then((m) => ({ default: m.AddCustomModelModal }))
);
const ExportImportModal = lazy(() =>
  import('./components/ExportImportModal').then((m) => ({ default: m.ExportImportModal }))
);

/** What the reader sees while a chunk is on its way. */
const PageLoading: React.FC<{ label: string }> = ({ label }) => (
  <p className="loading" role="status">
    {label}
  </p>
);

type Theme = 'dark' | 'light';
const THEME_KEY = 'frontier_radar_theme';

const storedTheme = (): Theme | null => {
  const stored = localStorage.getItem(THEME_KEY);
  return stored === 'dark' || stored === 'light' ? stored : null;
};

/** The reader's choice, or the system's until they make one. */
function useTheme(): [Theme, (theme: Theme) => void] {
  const [theme, setTheme] = useState<Theme>(
    () => storedTheme() ?? (window.matchMedia?.('(prefers-color-scheme: light)').matches ? 'light' : 'dark')
  );

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  useEffect(() => {
    const system = window.matchMedia?.('(prefers-color-scheme: light)');
    const follow = () => storedTheme() || setTheme(system.matches ? 'light' : 'dark');
    system?.addEventListener('change', follow);
    return () => system?.removeEventListener('change', follow);
  }, []);

  const choose = useCallback((next: Theme) => {
    localStorage.setItem(THEME_KEY, next);
    setTheme(next);
  }, []);

  return [theme, choose];
}

export function App() {
  const [theme, setTheme] = useTheme();
  // A release opens over the page it was opened from, which stays put.
  const { route, page: activePage, navigate, closeRelease } = useRoute();
  const isClosing = useRef(false);

  useEffect(() => {
    isClosing.current = false;
  }, [route]);

  useEffect(() => prefetchNextSteps(), []);
  const [userData, setUserData] = useState<UserPersonalData>(() => loadUserData());
  const [syncedModels, setSyncedModels] = useState<ModelEntry[]>(() => loadSavedSyncedModels());
  const [dbModels, setDbModels] = useState<ModelEntry[]>([]);
  const [remoteState, setRemoteState] = useState<RemoteCatalogState>('loading');
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(() => getLastSyncTime());

  // Auth state. The role comes from the account's server-side metadata, not
  // from the mere fact that a session exists.
  const { session, isAdmin } = useSession();

  // Comparison state
  const [comparingIds, setComparingIds] = useState<string[]>([]);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);
  const [isPaletteOpen, setIsPaletteOpen] = useState(false);

  // The command palette answers to the one keystroke every tool shares.
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsPaletteOpen((open) => !open);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  // A new page opens at the top. A release opens over its page, so the list
  // behind it keeps its place.
  useEffect(() => {
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, [activePage]);

  // The page fades out under the floating bars once it has moved beneath them.
  useEffect(() => {
    const onScroll = () => document.documentElement.classList.toggle('is-scrolled', window.scrollY > 16);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // No dialog from the page the reader left stays open over the next.
  useEffect(() => {
    setIsAddModalOpen(false);
    setIsExportModalOpen(false);
    setIsPaletteOpen(false);
  }, [route]);

  // Persist
  useEffect(() => {
    saveUserData(userData);
  }, [userData]);

  // Combine models. Precedence rules live in src/domain/catalog/compose.ts so
  // they can be pinned by tests (src/domain/catalog/__tests__/compose.test.ts).
  const allModels = useMemo<ModelEntry[]>(
    () =>
      attachScores(
        composeCatalog({
          custom: userData.customModels || [],
          remote: dbModels,
          bundled: withCuratedProvenance(INITIAL_MODELS),
          synced: syncedModels,
        }),
        scores as ScoreFile
      ),
    [userData.customModels, dbModels, syncedModels]
  );
  const allModelsRef = useRef<ModelEntry[]>(allModels);
  useEffect(() => {
    allModelsRef.current = allModels;
  }, [allModels]);

  // Auto-Sync Preferences
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => {
    return localStorage.getItem('frontier_radar_auto_sync') !== 'false';
  });
  const [autoSyncInterval, setAutoSyncInterval] = useState<number>(() => {
    return parseInt(localStorage.getItem('frontier_radar_auto_sync_interval') || '15', 10);
  });
  const [syncToast, setSyncToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const mountedRef = useRef(false);
  const syncSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
        toastTimerRef.current = null;
      }
    };
  }, []);

  const showSyncToast = useCallback((message: string, durationMs = 3000) => {
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    setSyncToast(message);
    toastTimerRef.current = window.setTimeout(() => {
      toastTimerRef.current = null;
      setSyncToast(null);
    }, durationMs);
  }, []);

  // Coordinated read-only Supabase fetch with offline/unconfigured fallback sync
  const triggerDailySync = useCallback(
    async (isSilent = false, isActive: () => boolean = () => mountedRef.current) => {
      if (!mountedRef.current || !isActive()) return;
      const requestId = ++syncSeqRef.current;
      setIsSyncing(true);
      try {
        const existingIds = new Set<string>();
        for (const model of allModelsRef.current) {
          if (!model.id.startsWith('synced-')) existingIds.add(model.id);
          if (model.stableId) existingIds.add(model.stableId);
        }

        const resolution = await resolveCatalogSync({
          isSupabaseConfigured,
          fetchRemoteModels: async () => await supabase.from('models').select('*'),
          runFallbackSync: () => runDailySync(existingIds),
        });

        if (!mountedRef.current || !isActive() || requestId !== syncSeqRef.current) return;

        if (resolution.remoteError) {
          console.error('Error fetching Supabase models:', resolution.remoteError);
        }

        setRemoteState(resolution.remoteState);
        if (resolution.fallbackResult?.failed) {
          setSyncedModels(resolution.fallbackResult.models);
          if (!isSilent) showSyncToast('Could not reach OpenRouter. Showing the last saved catalogue.', 4000);
          return;
        }
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setLastSyncTime(timeStr);

        if (resolution.remoteState === 'ready') {
          setDbModels(resolution.remoteModels);
          if (!isSilent) {
            showSyncToast('Up to date. No new releases.');
          }
          return;
        }

        if (resolution.fallbackResult) {
          setSyncedModels(resolution.fallbackResult.models);
          if (resolution.fallbackResult.newCount > 0) {
            const count = resolution.fallbackResult.newCount;
            showSyncToast(`${count} new ${count === 1 ? 'release' : 'releases'} indexed`, 4000);
          } else if (!isSilent) {
            showSyncToast('Up to date. No new releases.');
          }
        }
      } finally {
        // Whoever asked may be gone, but the button they pressed is not.
        if (mountedRef.current && requestId === syncSeqRef.current) {
          setIsSyncing(false);
        }
      }
    },
    [showSyncToast]
  );

  // Initial mount hydration: Supabase first; browser fallback sync only if unavailable
  useEffect(() => {
    let active = true;
    void triggerDailySync(true, () => active && mountedRef.current);
    return () => {
      active = false;
    };
  }, [triggerDailySync]);

  // Background Auto-Sync Timer & Visibility Change Auto-Check (offline/fallback mode only)
  useEffect(() => {
    localStorage.setItem('frontier_radar_auto_sync', String(autoSyncEnabled));
    localStorage.setItem('frontier_radar_auto_sync_interval', String(autoSyncInterval));

    if (remoteState !== 'fallback' || !autoSyncEnabled || autoSyncInterval <= 0) return;

    let active = true;
    const intervalMs = autoSyncInterval * 60 * 1000;
    const intervalTimer = window.setInterval(() => {
      if (active && mountedRef.current) {
        void triggerDailySync(true, () => active && mountedRef.current);
      }
    }, intervalMs);

    const handleVisibility = () => {
      if (active && mountedRef.current && document.visibilityState === 'visible') {
        void triggerDailySync(true, () => active && mountedRef.current);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      active = false;
      window.clearInterval(intervalTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [remoteState, autoSyncEnabled, autoSyncInterval, triggerDailySync]);

  // The release on the sheet
  const selectedModel = route.kind === 'model' ? allModels.find((m) => m.id === route.modelId) || null : null;

  // A link to a release the catalogue does not hold says so and shows the list.
  const isUnknown = route.kind === 'model' && !selectedModel && remoteState !== 'loading' && !isSyncing;
  useEffect(() => {
    if (!isUnknown) return;
    showSyncToast('That release is not in the catalogue.', 4000);
    navigate({ kind: 'page', page: 'models' }, { replace: true });
  }, [isUnknown, navigate, showSyncToast]);

  // Handlers
  const handleToggleBookmark = (id: string) => {
    setUserData((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.includes(id) ? prev.bookmarks.filter((b) => b !== id) : [...prev.bookmarks, id],
    }));
  };

  const handleToggleCompare = (id: string) => {
    if (comparingIds.length >= 3 && !comparingIds.includes(id)) {
      const dropped = allModels.find((model) => model.id === comparingIds[0]);
      showSyncToast(`Three is the most. ${dropped?.name ?? 'The first release'} was taken out.`, 4000);
    }
    setComparingIds((prev) => {
      if (prev.includes(id)) return prev.filter((item) => item !== id);
      if (prev.length >= 3) return [prev[1], prev[2], id];
      return [...prev, id];
    });
  };

  const handleSaveNote = (modelId: string, note: string, rating: number, customTags: string[]) => {
    setUserData((prev) => ({
      ...prev,
      notes: {
        ...prev.notes,
        [modelId]: { note, rating, customTags, updatedAt: new Date().toISOString() },
      },
    }));
  };

  const handleAddCustomModel = (newModel: ModelEntry) => {
    setUserData((prev) => ({
      ...prev,
      customModels: [newModel, ...prev.customModels],
    }));
    navigate({ kind: 'model', modelId: newModel.id });
  };

  const handleOpenModel = (id: string) => {
    const isFirst = route.kind === 'page';
    // From one release to another the sheet stays, so closing it still leads
    // back to the list.
    const open = () => navigate({ kind: 'model', modelId: id }, { replace: !isFirst });
    if (isFirst) carryLogo(id, 'open', open);
    else open();
  };

  const handleCloseModel = () => {
    // The sheet is still there until its transition starts, and a second press
    // on it would go back twice.
    if (route.kind !== 'model' || isClosing.current) return;
    isClosing.current = true;
    carryLogo(route.modelId, 'close', closeRelease);
  };

  const handleNavigate = (page: AppPage) => {
    navigate({ kind: 'page', page });
  };

  return (
    <>
      <div className="brand">
        <Radio aria-hidden="true" />
        <span>FrontierRadar</span>
      </div>
      <AppNav activePage={activePage} onNavigate={handleNavigate} compareCount={comparingIds.length} />

      {syncToast && <Toast key={syncToast}>{syncToast}</Toast>}

      <main key={activePage}>
        {activePage === 'models' && (
          <ModelsPage
            allModels={allModels}
            userData={userData}
            isSyncing={isSyncing}
            lastSyncTime={lastSyncTime}
            onOpenModel={handleOpenModel}
            onRunSync={() => triggerDailySync(false)}
            onToggleBookmark={handleToggleBookmark}
            comparingIds={comparingIds}
            onToggleCompare={handleToggleCompare}
          />
        )}

        {activePage === 'feed' && (
          <Suspense fallback={<PageLoading label="Opening the feed" />}>
            <KnowledgeFeed isAdmin={isAdmin} />
          </Suspense>
        )}

        {activePage === 'compare' && (
          <Suspense fallback={<PageLoading label="Setting up the showdown" />}>
            <ComparePage
              allModels={allModels}
              comparingIds={comparingIds}
              onToggleCompare={handleToggleCompare}
              onStage={setComparingIds}
              onOpenModel={handleOpenModel}
            />
          </Suspense>
        )}

        {activePage === 'live' && (
          <Suspense fallback={<PageLoading label="Reading the wire" />}>
            <LiveWireFeed />
          </Suspense>
        )}

        {activePage === 'settings' && (
          <Suspense fallback={<PageLoading label="Opening the settings" />}>
            <SettingsPage
              theme={theme}
              setTheme={setTheme}
              userData={userData}
              allModels={allModels}
              onOpenExportModal={() => setIsExportModalOpen(true)}
              onOpenAddModal={() => setIsAddModalOpen(true)}
              onToggleBookmark={handleToggleBookmark}
              onOpenModel={handleOpenModel}
              onSaveNote={handleSaveNote}
              isAdmin={isAdmin}
              autoSyncEnabled={autoSyncEnabled}
              setAutoSyncEnabled={setAutoSyncEnabled}
              autoSyncInterval={autoSyncInterval}
              setAutoSyncInterval={setAutoSyncInterval}
              lastSyncTime={lastSyncTime}
              isSyncing={isSyncing}
              onRunSync={() => triggerDailySync(false)}
              onLogout={async () => {
                if (session) await supabase.auth.signOut();
              }}
            />
          </Suspense>
        )}
      </main>
      <div className="edge edge-top" aria-hidden="true" />
      <div className="edge edge-bottom" aria-hidden="true" />

      {selectedModel && (
        <Suspense fallback={null}>
          <ReleaseSheet
            model={selectedModel}
            allModels={allModels}
            isBookmarked={userData.bookmarks.includes(selectedModel.id)}
            isComparing={comparingIds.includes(selectedModel.id)}
            userNote={userData.notes[selectedModel.id]}
            onClose={handleCloseModel}
            onToggleBookmark={handleToggleBookmark}
            onToggleCompare={handleToggleCompare}
            onCompareWith={(ids) => {
              setComparingIds(ids);
              handleNavigate('compare');
            }}
            onSaveNote={handleSaveNote}
            onOpenModel={handleOpenModel}
          />
        </Suspense>
      )}

      {isPaletteOpen && (
        <CommandPalette
          open={isPaletteOpen}
          onClose={() => setIsPaletteOpen(false)}
          models={allModels}
          onOpenModel={handleOpenModel}
          onNavigate={handleNavigate}
          onToggleTheme={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
          onRunSync={() => triggerDailySync(false)}
        />
      )}
      {isAddModalOpen && (
        <Suspense fallback={null}>
          <AddCustomModelModal onClose={() => setIsAddModalOpen(false)} onAddModel={handleAddCustomModel} />
        </Suspense>
      )}
      {isExportModalOpen && (
        <Suspense fallback={null}>
          <ExportImportModal
            onClose={() => setIsExportModalOpen(false)}
            userData={userData}
            allModels={allModels}
            onImportSuccess={(imported) => setUserData(imported)}
          />
        </Suspense>
      )}
    </>
  );
}

export default App;
