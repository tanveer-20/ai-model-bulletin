import { useState, useEffect, useMemo, useCallback } from 'react';
import { supabase } from './supabaseClient';
import type { Session } from '@supabase/supabase-js';
import type { ModelEntry, UserPersonalData } from './types/model';
import { loadUserData, saveUserData } from './services/storage';
import { loadSavedSyncedModels, runDailySync, getLastSyncTime } from './services/dailySync';
import { INITIAL_MODELS } from './data/modelsData';
import { BottomNav } from './components/BottomNav';
import { ModelsPage } from './components/ModelsPage';
import { KnowledgeFeed } from './components/KnowledgeFeed';
import { ModelDetailPage } from './components/ModelDetailPage';
import { ComparePage } from './components/ComparePage';
import { LiveWireFeed } from './components/LiveWireFeed';
import { SettingsPage } from './components/SettingsPage';
import { AddCustomModelModal } from './components/AddCustomModelModal';
import { ExportImportModal } from './components/ExportImportModal';
import { LoginPage } from './components/LoginPage';
import { Sparkles } from 'lucide-react';
import './App.css';

type AppPage = 'models' | 'feed' | 'compare' | 'live' | 'settings';

export function App() {
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    return (localStorage.getItem('frontier_radar_theme') as 'dark' | 'light') || 'dark';
  });
  const [activePage, setActivePage] = useState<AppPage>('models');
  const [userData, setUserData] = useState<UserPersonalData>(() => loadUserData());
  const [syncedModels, setSyncedModels] = useState<ModelEntry[]>(() => loadSavedSyncedModels());
  const [dbModels, setDbModels] = useState<ModelEntry[]>([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [lastSyncTime, setLastSyncTime] = useState(() => getLastSyncTime());

  // Auth state
  const [session, setSession] = useState<Session | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [hasEnteredApp, setHasEnteredApp] = useState(() => {
    return localStorage.getItem('aimb_entered') === 'true';
  });

  // Listen for Supabase auth state changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      if (session) {
        setIsAdmin(true);
        setHasEnteredApp(true);
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setIsAdmin(!!session);
      if (session) setHasEnteredApp(true);
    });

    return () => subscription.unsubscribe();
  }, []);

  // Detail page state
  const [selectedModelId, setSelectedModelId] = useState<string | null>(null);

  // Comparison state
  const [comparingIds, setComparingIds] = useState<string[]>([]);

  // Modals
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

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

  // Fetch Supabase Models
  useEffect(() => {
    async function fetchDbModels() {
      const { data, error } = await supabase.from('models').select('*');
      if (error) {
        console.error('Error fetching Supabase models:', error.message);
      } else if (data) {
        setDbModels(data as ModelEntry[]);
      }
    }
    fetchDbModels();
  }, []);

  // Combine models
  const allModels = useMemo<ModelEntry[]>(() => {
    const custom = userData.customModels || [];
    const map = new Map<string, ModelEntry>();
    custom.forEach((m) => map.set(m.id, m));
    dbModels.forEach((m) => map.set(m.id, m));
    if (dbModels.length === 0) {
      INITIAL_MODELS.forEach((m) => {
        if (!map.has(m.id)) map.set(m.id, m);
      });
    }
    syncedModels.forEach((m) => {
      if (!map.has(m.id)) map.set(m.id, m);
    });
    return Array.from(map.values());
  }, [userData.customModels, dbModels, syncedModels]);

  // Auto-Sync Preferences
  const [autoSyncEnabled, setAutoSyncEnabled] = useState<boolean>(() => {
    return localStorage.getItem('frontier_radar_auto_sync') !== 'false';
  });
  const [autoSyncInterval, setAutoSyncInterval] = useState<number>(() => {
    return parseInt(localStorage.getItem('frontier_radar_auto_sync_interval') || '15', 10);
  });
  const [syncToast, setSyncToast] = useState<string | null>(null);

  // Sync with optional user toast
  const triggerDailySync = useCallback(async (isSilent = false) => {
    setIsSyncing(true);
    try {
      const existingIds = new Set(allModels.filter((m) => !m.id.startsWith('synced-')).map((m) => m.id));
      const res = await runDailySync(existingIds);
      setSyncedModels(res.models);
      const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSyncTime(timeStr);

      if (res.newCount > 0) {
        setSyncToast(`⚡ ${res.newCount} new model drops auto-indexed!`);
        setTimeout(() => setSyncToast(null), 4000);
      } else if (!isSilent) {
        setSyncToast(`✓ Catalog verified (${res.models.length} live models active)`);
        setTimeout(() => setSyncToast(null), 3000);
      }
    } finally {
      setIsSyncing(false);
    }
  }, [allModels]);

  // Initial Sync
  useEffect(() => {
    triggerDailySync(true);
  }, []);

  // Background Auto-Sync Timer & Visibility Change Auto-Check
  useEffect(() => {
    localStorage.setItem('frontier_radar_auto_sync', String(autoSyncEnabled));
    localStorage.setItem('frontier_radar_auto_sync_interval', String(autoSyncInterval));

    if (!autoSyncEnabled || autoSyncInterval <= 0) return;

    const intervalMs = autoSyncInterval * 60 * 1000;
    const intervalTimer = setInterval(() => {
      triggerDailySync(true);
    }, intervalMs);

    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        triggerDailySync(true);
      }
    };
    document.addEventListener('visibilitychange', handleVisibility);

    return () => {
      clearInterval(intervalTimer);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [autoSyncEnabled, autoSyncInterval, triggerDailySync]);

  // Selected model for detail page
  const selectedModel = selectedModelId
    ? allModels.find((m) => m.id === selectedModelId) || null
    : null;

  // Handlers
  const handleToggleBookmark = (id: string) => {
    setUserData((prev) => ({
      ...prev,
      bookmarks: prev.bookmarks.includes(id)
        ? prev.bookmarks.filter((b) => b !== id)
        : [...prev.bookmarks, id]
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
        [modelId]: { note, rating, customTags, updatedAt: new Date().toISOString() }
      }
    }));
  };

  const handleAddCustomModel = (newModel: ModelEntry) => {
    setUserData((prev) => ({
      ...prev,
      customModels: [newModel, ...prev.customModels]
    }));
    setSelectedModelId(newModel.id);
  };

  const handleOpenModel = (id: string) => {
    setSelectedModelId(id);
  };

  const handleBackToFeed = () => {
    setSelectedModelId(null);
  };

  const handleNavigate = (page: AppPage) => {
    setSelectedModelId(null);
    setActivePage(page);
  };

  // Show login page if user hasn't entered the app yet
  if (!hasEnteredApp) {
    return (
      <LoginPage
        onSkip={() => {
          setHasEnteredApp(true);
          localStorage.setItem('aimb_entered', 'true');
        }}
        onAdminLogin={() => {
          setIsAdmin(true);
          setHasEnteredApp(true);
          localStorage.setItem('aimb_entered', 'true');
        }}
      />
    );
  }

  return (
    <div className="app-shell">
      {/* Auto-Sync Toast Notification */}
      {syncToast && (
        <div className="sync-toast-banner">
          <Sparkles size={14} style={{ color: 'var(--accent-blue)' }} />
          <span>{syncToast}</span>
        </div>
      )}

      {/* If a model is selected, show its detail page */}
      {selectedModel ? (
        <div className="page-transition" key={selectedModel.id}>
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
              onRunSync={triggerDailySync}
              onToggleBookmark={handleToggleBookmark}
              theme={theme}
              setTheme={setTheme}
              onOpenAddModal={() => setIsAddModalOpen(true)}
              comparingIds={comparingIds}
              onToggleCompare={handleToggleCompare}
              onNavigateToCompare={() => handleNavigate('compare')}
            />
          )}

          {activePage === 'feed' && (
            <KnowledgeFeed isAdmin={isAdmin} />
          )}

          {activePage === 'compare' && (
            <ComparePage
              allModels={allModels}
              comparingIds={comparingIds}
              onToggleCompare={handleToggleCompare}
              onClearCompare={() => setComparingIds([])}
              onOpenModel={handleOpenModel}
            />
          )}

          {activePage === 'live' && (
            <div className="feed-page">
              <div className="feed-header">
                <div>
                  <h1 style={{ fontSize: '1.5rem', fontWeight: 800, letterSpacing: '-0.03em' }}>Live Wire</h1>
                  <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>Real-time AI news from Hacker News, ArXiv, and more</p>
                </div>
              </div>
              <LiveWireFeed />
            </div>
          )}

          {activePage === 'settings' && (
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
                setIsAdmin(false);
                setHasEnteredApp(false);
                localStorage.removeItem('aimb_entered');
              }}
            />
          )}
        </div>
      )}

      {/* Bottom Navigation */}
      <BottomNav
        activePage={activePage}
        onNavigate={handleNavigate}
        compareCount={comparingIds.length}
      />

      {/* Modals */}
      {isAddModalOpen && (
        <AddCustomModelModal
          onClose={() => setIsAddModalOpen(false)}
          onAddModel={handleAddCustomModel}
        />
      )}
      {isExportModalOpen && (
        <ExportImportModal
          onClose={() => setIsExportModalOpen(false)}
          userData={userData}
          allModels={allModels}
          onImportSuccess={(imported) => setUserData(imported)}
        />
      )}
    </div>
  );
}

export default App;
