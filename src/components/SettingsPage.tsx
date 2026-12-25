import { useState } from 'react';
import { ChevronDown, ChevronRight, RefreshCw, X } from 'lucide-react';
import type { ModelEntry, UserPersonalData } from '../types/model';
import { releaseDay, shortDate } from '../domain/catalog/present';
import { useSession } from '../services/session';
import { isSupabaseConfigured } from '../supabaseClient';
import { ModelLogo } from './BrandMark';
import { SignInDialog } from './SignInDialog';
import { keepFocus } from '../services/focus';
import './SettingsPage.css';

interface SettingsPageProps {
  theme: 'dark' | 'light';
  setTheme: (t: 'dark' | 'light') => void;
  userData: UserPersonalData;
  allModels: ModelEntry[];
  onOpenExportModal: () => void;
  onOpenAddModal: () => void;
  onToggleBookmark: (id: string) => void;
  onOpenModel: (id: string) => void;
  onSaveNote: (id: string, note: string, rating: number, tags: string[]) => void;
  isAdmin?: boolean;
  onLogout?: () => void;
  autoSyncEnabled?: boolean;
  setAutoSyncEnabled?: (enabled: boolean) => void;
  autoSyncInterval?: number;
  setAutoSyncInterval?: (mins: number) => void;
  lastSyncTime?: string;
  isSyncing?: boolean;
  onRunSync?: () => void;
}

const THEMES = [
  ['light', 'Light'],
  ['dark', 'Dark'],
] as const;

const Row: React.FC<{ title: string; detail?: React.ReactNode; children?: React.ReactNode }> = ({
  title,
  detail,
  children,
}) => (
  <div className="settings-row">
    <div className="settings-label">
      <span>{title}</span>
      {detail && <small>{detail}</small>}
    </div>
    {children}
  </div>
);

export const SettingsPage: React.FC<SettingsPageProps> = ({
  theme,
  setTheme,
  userData,
  allModels,
  onOpenExportModal,
  onOpenAddModal,
  onToggleBookmark,
  onOpenModel,
  isAdmin,
  onLogout,
  autoSyncEnabled = true,
  setAutoSyncEnabled,
  autoSyncInterval = 15,
  setAutoSyncInterval,
  lastSyncTime,
  isSyncing = false,
  onRunSync,
}) => {
  const { session } = useSession();
  const [isSigningIn, setIsSigningIn] = useState(false);
  const [now] = useState(() => new Date());
  const saved = allModels.filter((model) => userData.bookmarks.includes(model.id));

  return (
    <div className="page settings">
      <header className="page-head">
        <h1>Settings</h1>
      </header>

      <h2 id="set-look">Appearance</h2>
      <section className="settings-section" aria-labelledby="set-look">
        <Row title="Theme">
          <div className="choice" role="radiogroup" aria-label="Theme">
            {THEMES.map(([value, label]) => (
              <label key={value}>
                <input
                  type="radio"
                  name="theme"
                  value={value}
                  checked={theme === value}
                  onChange={() => setTheme(value)}
                />
                <span>{label}</span>
              </label>
            ))}
          </div>
        </Row>
      </section>

      <h2 id="set-catalogue">Catalogue</h2>
      <section className="settings-section" aria-labelledby="set-catalogue">
        {onRunSync && (
          <Row
            title="New releases"
            detail={
              <>
                {allModels.length} releases.{' '}
                {lastSyncTime ? (
                  <>
                    Last checked <span className="sync-time">{lastSyncTime}</span>.
                  </>
                ) : (
                  'Not checked yet.'
                )}
              </>
            }
          >
            <button type="button" className="btn" onClick={onRunSync} disabled={isSyncing}>
              <RefreshCw className={isSyncing ? 'spin' : undefined} aria-hidden="true" />
              {isSyncing ? 'Checking' : 'Check now'}
            </button>
          </Row>
        )}
        {setAutoSyncEnabled && (
          <label className="settings-row">
            <span className="settings-label">
              <span id="sync-title">Check in the background</span>
              <small>Looks for new releases while the app is open.</small>
            </span>
            <input
              type="checkbox"
              role="switch"
              className="switch"
              aria-labelledby="sync-title"
              checked={autoSyncEnabled}
              onChange={(event) => setAutoSyncEnabled(event.target.checked)}
            />
          </label>
        )}
        {autoSyncEnabled && setAutoSyncInterval && (
          <Row title="How often">
            <span className="select">
              <select
                aria-label="How often to check"
                value={autoSyncInterval}
                onChange={(event) => setAutoSyncInterval(Number(event.target.value))}
              >
                <option value={5}>Every 5 minutes</option>
                <option value={15}>Every 15 minutes</option>
                <option value={30}>Every 30 minutes</option>
                <option value={60}>Every hour</option>
              </select>
              <ChevronDown aria-hidden="true" />
            </span>
          </Row>
        )}
      </section>

      <h2 id="set-data">Your data</h2>
      <section className="settings-section" aria-labelledby="set-data">
        <button type="button" className="settings-row" onClick={onOpenAddModal}>
          <span className="settings-label">
            <span>Add a release</span>
            <small>Keep track of one the catalogue does not have.</small>
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
        <button type="button" className="settings-row" onClick={onOpenExportModal}>
          <span className="settings-label">
            <span>Back up and restore</span>
            <small>Your saved releases, notes and additions.</small>
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
      </section>

      <h2 id="set-account">Account</h2>
      <section className="settings-section" aria-labelledby="set-account">
        {session ? (
          <Row
            title={session.user.email ?? 'Signed in'}
            detail={isAdmin ? 'Editor. You can publish to the Feed.' : 'Signed in, without publishing rights.'}
          >
            {onLogout && (
              <button type="button" className="btn" onClick={onLogout}>
                Sign out
              </button>
            )}
          </Row>
        ) : (
          <Row
            title="Not signed in"
            detail={
              isSupabaseConfigured
                ? 'Only editors who publish to the Feed need an account.'
                : 'This copy of the app is not connected to a server, so there is nothing to sign in to.'
            }
          >
            {isSupabaseConfigured && (
              <button type="button" className="btn" onClick={() => setIsSigningIn(true)}>
                Sign in
              </button>
            )}
          </Row>
        )}
      </section>

      <h2 id="set-saved">Saved releases</h2>
      <section className="settings-section" aria-labelledby="set-saved">
        {saved.length > 0 ? (
          <ul>
            {saved.map((model) => {
              const day = releaseDay(model);
              return (
                <li key={model.id} className="settings-saved">
                  <button type="button" onClick={() => onOpenModel(model.id)}>
                    <ModelLogo model={model} />
                    <span className="settings-label">
                      <span>{model.name}</span>
                      <small>
                        {model.creator}
                        {day && `, ${shortDate(day, now)}`}
                      </small>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    aria-label={`Remove ${model.name} from saved`}
                    title="Remove from saved"
                    onClick={(event) => {
                      keepFocus(event.currentTarget, '.settings-saved .icon-btn');
                      onToggleBookmark(model.id);
                    }}
                  >
                    <X aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        ) : (
          <Row title="Nothing saved yet" detail="Press the bookmark on any release to keep it here." />
        )}
      </section>

      {isSigningIn && <SignInDialog onClose={() => setIsSigningIn(false)} />}
    </div>
  );
};
