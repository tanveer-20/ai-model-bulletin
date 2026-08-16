import { Newspaper, GitCompare, Radio, Settings } from 'lucide-react';

type AppPage = 'feed' | 'compare' | 'live' | 'settings';

interface BottomNavProps {
  activePage: AppPage;
  onNavigate: (page: AppPage) => void;
  compareCount: number;
}

export const BottomNav: React.FC<BottomNavProps> = ({ activePage, onNavigate, compareCount }) => {
  const tabs: { id: AppPage; label: string; icon: React.ReactNode }[] = [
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
          aria-label={tab.label}
        >
          <span className="bottom-nav-icon">
            {tab.icon}
            {tab.id === 'compare' && compareCount > 0 && (
              <span className="bottom-nav-badge">{compareCount}</span>
            )}
          </span>
          <span className="bottom-nav-label">{tab.label}</span>
        </button>
      ))}
    </nav>
  );
};
