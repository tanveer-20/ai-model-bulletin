import { Cpu, GitCompare, Newspaper, Radio, Settings, type LucideIcon } from 'lucide-react';
import type { AppPage } from '../../services/router';

export type { AppPage };

export interface NavItem {
  id: AppPage;
  label: string;
  icon: LucideIcon;
}

/**
 * The destinations of the application.
 *
 * The desktop rail and the mobile dock render the same list, so a new
 * destination cannot appear in one and be forgotten in the other.
 */
export const NAV_ITEMS: NavItem[] = [
  { id: 'models', label: 'Models', icon: Cpu },
  { id: 'feed', label: 'Feed', icon: Newspaper },
  { id: 'compare', label: 'Compare', icon: GitCompare },
  { id: 'live', label: 'Live', icon: Radio },
  { id: 'settings', label: 'Settings', icon: Settings },
];
