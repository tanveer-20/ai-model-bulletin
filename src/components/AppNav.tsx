import { Radio } from 'lucide-react';
import { NAV_ITEMS, type AppPage } from './nav/items';

interface AppNavProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  compareCount: number;
}

/**
 * The application's navigation.
 *
 * One element, two presentations: a rail down the left on a wide screen, and
 * a floating dock along the bottom on a narrow one. It is deliberately a
 * single landmark — rendering the same destinations twice would put two
 * navigation landmarks and two copies of every destination in the document.
 */
export const AppNav: React.FC<AppNavProps> = ({ activePage, onNavigate, compareCount }) => {
  return (
    <nav className="app-nav" aria-label="Primary">
      <div className="app-nav-brand">
        <span className="app-nav-mark" aria-hidden="true">
          <Radio size={18} />
        </span>
        <span className="app-nav-name">
          <span className="app-nav-title">Frontier Radar</span>
          <span className="app-nav-subtitle">Model intelligence</span>
        </span>
      </div>

      <ul className="app-nav-items">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activePage === item.id;

          return (
            <li key={item.id} className="app-nav-item-wrap">
              <button
                type="button"
                className={`app-nav-item ${isActive ? 'active' : ''}`}
                onClick={() => onNavigate(item.id)}
                aria-current={isActive ? 'page' : undefined}
              >
                <span className="app-nav-icon" aria-hidden="true">
                  <Icon size={20} />
                </span>
                <span className="app-nav-label">{item.label}</span>
                {item.id === 'compare' && compareCount > 0 && (
                  <span className="app-nav-count" aria-hidden="true">
                    {compareCount}
                  </span>
                )}
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
};
