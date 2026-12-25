import { NAV_ITEMS, type AppPage } from './nav/items';
import { Segments } from './Segments';

interface AppNavProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  compareCount: number;
}

/**
 * The application's navigation: one landmark, at the top of a wide screen and
 * under the thumb on a narrow one.
 */
export const AppNav: React.FC<AppNavProps> = ({ activePage, onNavigate, compareCount }) => (
  <Segments
    kind="navigation"
    label="Primary"
    className="app-nav"
    value={activePage}
    onSelect={onNavigate}
    segments={NAV_ITEMS.map(({ id, label, icon: Icon }) => ({
      id,
      content: (
        <>
          <Icon aria-hidden="true" />
          <span>{label}</span>
          {id === 'compare' && compareCount > 0 && (
            <span className="app-nav-count" aria-hidden="true">
              {compareCount}
            </span>
          )}
        </>
      ),
    }))}
  />
);
