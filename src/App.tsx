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
import { useSession } from './services/session';
import { useRoute, type AppPage } from './services/router';
import { INITIAL_MODELS } from './data/modelsData';
import { composeCatalog } from './domain/catalog/compose';
import { withCuratedProvenance } from './domain/catalog/curated';
import { AppNav } from './components/AppNav';
import { ModelsPage } from './components/ModelsPage';
import { CommandPalette } from './components/CommandPalette';
import { LoginPage } from './components/LoginPage';
import './App.css';
import './styles/utilities.css';

/**
 * Everything the reader does not arrive on is fetched when they arrive on it.
 *
 * The radar is the landing route and stays in the first bundle. The feed,
 * the comparison, the live wire, the settings and the detail page are each
 * their own chunk, and the hundred and forty-six articles behind the feed
 * are fetched when the feed opens.
 */
const KnowledgeFeed = lazy(() => import('./components/KnowledgeFeed').then((m) => ({ default: m.KnowledgeFeed })));
const loadModelDetailPage = () => import('./components/ModelDetailPage');
const loadComparePage = () => import('./components/ComparePage');
const ModelDetailPage = lazy(() => loadModelDetailPage().then((m) => ({ default: m.ModelDetailPage })));
const ComparePage = lazy(() => loadComparePage().then((m) => ({ default: m.ComparePage })));

/**
 * The Radar's two next steps are a model's details and the comparison. Their
 * chunks are fetched once the browser is idle, so the first click does not
 * wait on a cold download behind a blank "Opening the details" screen.
 * The Feed is left out on purpose: its pool is the largest thing shipped.
 */
function prefetchNextSteps(): () => void {
  const run = () => {
    void loadModelDetailPage();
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
  <div className="page-loading" role="status" aria-live="polite">
    <span className="page-loading-dot" />
    <span>{label}</span>
  </div>
);

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('frontier_radar_theme') as 'dark' | 'light') || 'dark';
  });
  const { route, navigate } = useRoute();
  const activePage: AppPage = route.kind === 'page' ? route.page : 'models';
  const [lastListPage, setLastListPage] = useState<AppPage>('models');

  useEffect(() => {
    if (route.kind === 'page') {
      setLastListPage(route.page);
    }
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
  const [hasEnteredApp, setHasEnteredApp] = useState(() => {
    return localStorage.getItem('aimb_entered') === 'true';
  });

  useEffect(() => {
    if (session) setHasEnteredApp(true);
  }, [session]);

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

  // Theme and Scroll Restoration
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('frontier_radar_theme', theme);

    // Prevent browser from jumping to bottom on refresh due to async model loading
    if ('scrollRestoration' in window.history) {
      window.history.scrollRestoration = 'manual';
    }
    window.scrollTo(0, 0);
  }, [theme]);

  // Persist
  useEffect(() => {
    saveUserData(userData);
  }, [userData]);

  // Combine models. Precedence rules live in src/domain/catalog/compose.ts so
  // they can be pinned by tests (src/domain/catalog/__tests__/compose.test.ts).
  const allModels = useMemo<ModelEntry[]>(
    () =>
      composeCatalog({
        custom: userData.customModels || [],
        remote: dbModels,
        bundled: withCuratedProvenance(INITIAL_MODELS),
        synced: syncedModels,
      }),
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
        const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        setLastSyncTime(timeStr);

        if (resolution.remoteState === 'ready') {
          setDbModels(resolution.remoteModels);
          if (!isSilent) {
            showSyncToast(`Catalog verified: ${resolution.remoteModels.length} releases live`);
          }
          return;
        }

        if (resolution.fallbackResult) {
          setSyncedModels(resolution.fallbackResult.models);
          if (resolution.fallbackResult.newCount > 0) {
            const count = resolution.fallbackResult.newCount;
            showSyncToast(`${count} new ${count === 1 ? 'release' : 'releases'} indexed`, 4000);
          } else if (!isSilent) {
            showSyncToast(`Catalog verified: ${resolution.fallbackResult.models.length} releases live`);
          }
        }
      } finally {
        if (mountedRef.current && isActive() && requestId === syncSeqRef.current) {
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

  // Selected model for detail page
  const selectedModel = route.kind === 'model' ? allModels.find((m) => m.id === route.modelId) || null : null;

  // Handlers
  const handleToggleBookmark = (id: string) => {
    setUserData((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.includes(id) ? prev.bookmarks.filter((b) => b !== id) : [...prev.bookmarks, id],
    }));
  };

  const handleToggleCompare = (id: string) => {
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
    if (route.kind === 'page') {
      setLastListPage(route.page);
    }
    navigate({ kind: 'model', modelId: id });
  };

  const handleBackToFeed = () => {
    navigate({ kind: 'page', page: lastListPage });
  };

  const handleNavigate = (page: AppPage) => {
    navigate({ kind: 'page', page });
  };

  // Show login page if user hasn't entered the app yet
  if (!hasEnteredApp) {
    return (
      <LoginPage
        onSkip={() => {
          setHasEnteredApp(true);
          localStorage.setItem('aimb_entered', 'true');
        }}
        onSignedIn={() => {
          setHasEnteredApp(true);
          localStorage.setItem('aimb_entered', 'true');
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* One navigation, presented as a rail on a wide screen and a dock on
          a narrow one. */}
      <AppNav activePage={activePage} onNavigate={handleNavigate} compareCount={comparingIds.length} />

      <div className="app-main">
        {/* Sync result, said plainly once */}
        {syncToast && (
          <div className="sync-toast-banner" role="status" aria-live="polite">
            <span>{syncToast}</span>
          </div>
        )}

        {/* If a model is selected, show its detail page */}
        {selectedModel ? (
          <div className="page-transition" key={selectedModel.id}>
            <Suspense fallback={<PageLoading label="Opening the details" />}>
              <ModelDetailPage
                model={selectedModel}
                allModels={allModels}
                isBookmarked={userData.bookmarks.includes(selectedModel.id)}
                isComparing={comparingIds.includes(selectedModel.id)}
                userNote={userData.notes[selectedModel.id]}
                onBack={handleBackToFeed}
                onToggleBookmark={handleToggleBookmark}
                onToggleCompare={(id) => {
                  handleToggleCompare(id);
                  if (!comparingIds.includes(id)) {
                    // If it was just added to compare, navigate to compare page
                    handleNavigate('compare');
                  }
                }}
                onSaveNote={handleSaveNote}
                onOpenModel={handleOpenModel}
              />
            </Suspense>
          </div>
        ) : (
          <div className="page-transition" key={activePage}>
            {activePage === 'models' && (
              <ModelsPage
                allModels={allModels}
                userData={userData}
                isSyncing={isSyncing}
                lastSyncTime={lastSyncTime}
                onOpenModel={handleOpenModel}
                onRunSync={() => triggerDailySync(false)}
                onToggleBookmark={handleToggleBookmark}
                theme={theme}
                setTheme={setTheme}
                onOpenAddModal={() => setIsAddModalOpen(true)}
                comparingIds={comparingIds}
                onToggleCompare={handleToggleCompare}
                onNavigateToCompare={() => handleNavigate('compare')}
                onOpenPalette={() => setIsPaletteOpen(true)}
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
                  onClearCompare={() => setComparingIds([])}
                  onOpenModel={handleOpenModel}
                />
              </Suspense>
            )}

            {activePage === 'live' && (
              <div className="feed-page">
                <div className="feed-header">
                  <div>
                    <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Live Wire</h1>
                    <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>
                      AI release news from Hacker News, ArXiv, and more
                    </p>
                  </div>
                </div>
                <Suspense fallback={<PageLoading label="Reading the wire" />}>
                  <LiveWireFeed />
                </Suspense>
              </div>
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
                    if (session) {
                      await supabase.auth.signOut();
                    }
                    setHasEnteredApp(false);
                    localStorage.removeItem('aimb_entered');
                  }}
                />
              </Suspense>
            )}
          </div>
        )}
      </div>

      {/* Modals */}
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
    </div>
  );
}

export default App;
