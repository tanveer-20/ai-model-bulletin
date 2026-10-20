import { Newspaper, GitCompare, Radio, Settings, Cpu } from 'lucide-react';

type AppPage = 'models' | 'feed' | 'compare' | 'live' | 'settings';

interface BottomNavProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  compareCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activePage, onNavigate, compareCount }) => {
  const tabs: { id: AppPage; label: string; icon: React.ReactNode }[] = [
    { id: 'models', label: 'Models', icon: <Cpu size={20} /> },
    { id: 'feed', label: 'Feed', icon: <Newspaper size={20} /> },
    { id: 'compare', label: 'Compare', icon: <GitCompare size={20} /> },
    { id: 'live', label: 'Live', icon: <Radio size={20} /> },
    { id: 'settings', label: 'Settings', icon: <Settings size={20} /> },
  ];

  return (
    <nav className="bottom-nav">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          className={`bottom-nav-item ${activePage === tab.id ? 'active' : ''}`}
          onClick={() => onNavigate(tab.id)}
        >
          <span className="bottom-nav-icon">
            {tab.icon}
            {tab.id === 'compare' && compareCount > 0 && (
              <span className="bottom-nav-badge" aria-hidden="true">
                {compareCount}
              </span>
            )}
          </span>
          <span className="bottom-nav-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};
