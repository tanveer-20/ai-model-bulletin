import { useEffect, useMemo, useRef, useState } from 'react';
import { CornerDownLeft, Cpu, Moon, RefreshCw, Search, Sun } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import type { AppPage } from './nav/items';
import { rankByMatch } from '../utils/fuzzy';

interface CommandPaletteProps {
  open: boolean;
  onClose: () => void;
  models: ModelEntry[];
  onOpenModel: (id: string) => void;
  onNavigate: (page: AppPage) => void;
  onToggleTheme: () => void;
  onRunSync: () => void;
}

interface PaletteEntry {
  key: string;
  group: string;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  run: () => void;
}

/**
 * The command palette.
 *
 * A reader who knows what they want should not have to hunt for it: one
 * keystroke opens a search over the catalogue and the application's commands.
 */
export const CommandPalette: React.FC<CommandPaletteProps> = ({
  open,
  onClose,
  models,
  onOpenModel,
  onNavigate,
  onToggleTheme,
  onRunSync,
}) => {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      // The input takes the focus, so the reader can type straight away.
      requestAnimationFrame(() => inputRef.current?.focus());
    }
  }, [open]);

  const commands = useMemo<PaletteEntry[]>(() => {
    const navigation: PaletteEntry[] = [
      { key: 'nav-models', group: 'Go to', label: 'Models', icon: <Cpu size={15} />, run: () => onNavigate('models') },
      { key: 'nav-feed', group: 'Go to', label: 'Feed', icon: <Cpu size={15} />, run: () => onNavigate('feed') },
      { key: 'nav-compare', group: 'Go to', label: 'Compare', icon: <Cpu size={15} />, run: () => onNavigate('compare') },
      { key: 'nav-live', group: 'Go to', label: 'Live Wire', icon: <Cpu size={15} />, run: () => onNavigate('live') },
      { key: 'nav-settings', group: 'Go to', label: 'Settings', icon: <Cpu size={15} />, run: () => onNavigate('settings') },
    ];

    const actions: PaletteEntry[] = [
      {
        key: 'action-theme',
        group: 'Actions',
        label: 'Switch the theme',
        icon: <Sun size={15} />,
        run: onToggleTheme,
      },
      {
        key: 'action-sync',
        group: 'Actions',
        label: 'Sync the catalogue now',
        icon: <RefreshCw size={15} />,
        run: onRunSync,
      },
    ];

    const modelEntries: PaletteEntry[] = models.map((model) => ({
      key: `model-${model.id}`,
      group: 'Models',
      label: model.name,
      hint: model.creator,
      icon: <Cpu size={15} />,
      run: () => onOpenModel(model.id),
    }));

    return [...navigation, ...actions, ...modelEntries];
  }, [models, onNavigate, onOpenModel, onRunSync, onToggleTheme]);

  const results = useMemo(() => {
    const searchText = (entry: PaletteEntry) => `${entry.label} ${entry.hint ?? ''} ${entry.group}`;
    return rankByMatch(query, commands, searchText);
  }, [commands, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  if (!open) return null;

  const runActive = () => {
    const entry = results[activeIndex];
    if (!entry) return;
    entry.run();
    onClose();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index + 1) % results.length : 0));
      return;
    }
    if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((index) => (results.length ? (index - 1 + results.length) % results.length : 0));
      return;
    }
    if (event.key === 'Enter') {
      event.preventDefault();
      runActive();
    }
  };

  let lastGroup = '';

  return (
    <div className="modal-overlay palette-overlay" onClick={onClose}>
      <div
        className="modal-content palette-content"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-label="Command palette"
      >
        <div className="palette-search">
          <Search size={16} className="palette-search-icon" aria-hidden="true" />
          <input
            ref={inputRef}
            className="palette-input"
            type="text"
            placeholder="Search models, or type a command…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Search models and commands"
            aria-controls="palette-results"
          />
          <kbd className="palette-hint">Esc</kbd>
        </div>

        <div className="palette-results" id="palette-results" ref={listRef} role="listbox">
          {results.length === 0 && (
            <p className="palette-empty">Nothing matches “{query}”.</p>
          )}

          {results.map((entry, index) => {
            const showGroup = entry.group !== lastGroup;
            lastGroup = entry.group;

            return (
              <div key={entry.key}>
                {showGroup && <div className="palette-group">{entry.group}</div>}
                <button
                  type="button"
                  role="option"
                  aria-selected={index === activeIndex}
                  className={`palette-item ${index === activeIndex ? 'active' : ''}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => {
                    entry.run();
                    onClose();
                  }}
                >
                  <span className="palette-item-icon" aria-hidden="true">
                    {entry.icon}
                  </span>
                  <span className="palette-item-label">
                    {entry.label}
                    {entry.hint && <span className="palette-item-hint">{entry.hint}</span>}
                  </span>
                  {index === activeIndex && (
                    <CornerDownLeft size={14} className="palette-item-enter" aria-hidden="true" />
                  )}
                </button>
              </div>
            );
          })}
        </div>

        <div className="palette-footer">
          <span>
            <kbd>↑</kbd>
            <kbd>↓</kbd> to move
          </span>
          <span>
            <kbd>↵</kbd> to open
          </span>
          <span className="palette-footer-theme">
            <Moon size={12} aria-hidden="true" /> theme
          </span>
        </div>
      </div>
    </div>
  );
};
