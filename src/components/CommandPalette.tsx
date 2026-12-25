import { useEffect, useMemo, useRef, useState } from 'react';
import { RefreshCw, Search, SunMoon } from 'lucide-react';
import type { ModelEntry } from '../types/model';
import { NAV_ITEMS, type AppPage } from './nav/items';
import { rankByMatch } from '../utils/fuzzy';
import { ModelLogo } from './BrandMark';
import { Dialog } from './Dialog';
import './CommandPalette.css';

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

const searchText = (entry: PaletteEntry) => `${entry.label} ${entry.hint ?? ''} ${entry.group}`;

/** Bring each group's entries together, the group with the best match first. */
function byGroup(entries: PaletteEntry[]): [string, PaletteEntry[]][] {
  const groups = new Map<string, PaletteEntry[]>();
  for (const entry of entries) {
    const group = groups.get(entry.group);
    if (group) group.push(entry);
    else groups.set(entry.group, [entry]);
  }
  return [...groups];
}

/**
 * The command palette: one keystroke opens a search over the catalogue and
 * the application's commands. Focus stays in the field; the arrows move the
 * highlighted option.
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
  const [active, setActive] = useState(0);
  const list = useRef<HTMLDivElement>(null);

  const entries = useMemo<PaletteEntry[]>(
    () => [
      ...NAV_ITEMS.map(({ id, label, icon: Icon }) => ({
        key: `nav-${id}`,
        group: 'Go to',
        label,
        icon: <Icon />,
        run: () => onNavigate(id),
      })),
      { key: 'action-theme', group: 'Actions', label: 'Switch the theme', icon: <SunMoon />, run: onToggleTheme },
      { key: 'action-sync', group: 'Actions', label: 'Check for new releases', icon: <RefreshCw />, run: onRunSync },
      ...models.map((model) => ({
        key: `model-${model.id}`,
        group: 'Models',
        label: model.name,
        hint: model.creator,
        icon: <ModelLogo model={model} />,
        run: () => onOpenModel(model.id),
      })),
    ],
    [models, onNavigate, onOpenModel, onRunSync, onToggleTheme]
  );

  const groups = useMemo(() => byGroup(rankByMatch(query, entries, searchText)), [entries, query]);
  const results = groups.flatMap(([, group]) => group);

  useEffect(() => {
    list.current?.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' });
  }, [active, query]);

  if (!open) return null;

  const run = (entry: PaletteEntry | undefined) => {
    if (!entry) return;
    onClose();
    entry.run();
  };

  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.nativeEvent.isComposing) return;
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    if (step) {
      event.preventDefault();
      setActive((index) => (results.length ? (index + step + results.length) % results.length : 0));
    } else if (event.key === 'Enter') {
      event.preventDefault();
      run(results[active]);
    }
  };

  return (
    <Dialog title="Command palette" bare className="palette" onClose={onClose} maxWidth={620}>
      <div className="palette-search">
        <Search aria-hidden="true" />
        <input
          type="text"
          role="combobox"
          data-autofocus
          placeholder="Search models, or type a command"
          aria-label="Search models and commands"
          aria-expanded={results.length > 0}
          aria-controls="palette-results"
          aria-activedescendant={results[active] && `palette-${results[active].key}`}
          aria-autocomplete="list"
          autoComplete="off"
          spellCheck={false}
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setActive(0);
          }}
          onKeyDown={onKeyDown}
        />
        <button type="button" className="link-btn" onClick={onClose}>
          Close
        </button>
      </div>

      <div className="palette-results" id="palette-results" ref={list} role="listbox" aria-label="Results">
        {groups.map(([group, members]) => (
          <div key={group} role="group" aria-label={group}>
            <div className="palette-group" aria-hidden="true">
              {group}
            </div>
            {members.map((entry) => {
              const index = results.indexOf(entry);
              return (
                <div
                  key={entry.key}
                  id={`palette-${entry.key}`}
                  role="option"
                  aria-selected={index === active}
                  className="palette-item"
                  onPointerMove={() => index !== active && setActive(index)}
                  onClick={() => run(entry)}
                >
                  <span className="palette-icon" aria-hidden="true">
                    {entry.icon}
                  </span>
                  <span className="palette-label">{entry.label}</span>
                  {entry.hint && <span className="palette-hint">{entry.hint}</span>}
                </div>
              );
            })}
          </div>
        ))}
      </div>
      {results.length === 0 && (
        <p className="palette-empty" role="status">
          Nothing matches “{query.trim()}”.
        </p>
      )}
    </Dialog>
  );
};
