import type { UserPersonalData, ModelEntry } from '../types/model';

const STORAGE_KEY = 'frontier_radar_user_data_v2';
const OLD_STORAGE_KEY = 'frontier_radar_user_data_v1';

const DEFAULT_DATA: UserPersonalData = {
  bookmarks: ['gpt-5-6-sol', 'claude-fable-5', 'gemini-3-7-flash', 'grok-4-6', 'kimi-k3'],
  notes: {
    'gpt-5-6-sol': {
      note: 'Tested on OpenAI platform with Cerebras Ultrafast mode. Instantaneous 400 tok/s delivery and 88.6% SWE-bench Verified coding.',
      rating: 5,
      customTags: ['Flagship SOTA', 'Cerebras Ultrafast'],
      updatedAt: new Date().toISOString()
    },
    'claude-fable-5': {
      note: 'Anthropic Mythos-class autonomous agent. Exceptional architectural taste in full-stack refactoring with zero boilerplate.',
      rating: 5,
      customTags: ['Proactive Agent', 'SWE-bench Leader'],
      updatedAt: new Date().toISOString()
    },
    'kimi-k3': {
      note: '2.8 Trillion parameter open weights with Delta Attention. Best open-source model for local self-hosted swarm execution.',
      rating: 5,
      customTags: ['Open Weight 2.8T', 'Swarm Agent'],
      updatedAt: new Date().toISOString()
    }
  },
  customModels: []
};

export function loadUserData(): UserPersonalData {
  try {
    // Clear old version cache
    if (localStorage.getItem(OLD_STORAGE_KEY)) {
      localStorage.removeItem(OLD_STORAGE_KEY);
    }
    // Also clear stale synced model cache from old version
    if (localStorage.getItem('frontier_radar_synced_models_v1')) {
      localStorage.removeItem('frontier_radar_synced_models_v1');
    }
    if (localStorage.getItem('frontier_radar_synced_models_v2')) {
      localStorage.removeItem('frontier_radar_synced_models_v2');
    }
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_DATA;
    const parsed = JSON.parse(raw);
    return {
      bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : DEFAULT_DATA.bookmarks,
      notes: parsed.notes || DEFAULT_DATA.notes,
      customModels: Array.isArray(parsed.customModels) ? parsed.customModels : []
    };
  } catch (err) {
    console.error('Error loading user data from localStorage:', err);
    return DEFAULT_DATA;
  }
}

export function saveUserData(data: UserPersonalData): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch (err) {
    console.error('Error saving user data to localStorage:', err);
  }
}

export function exportUserDataJSON(data: UserPersonalData, allModels: ModelEntry[]): string {
  const exportPayload = {
    exportDate: new Date().toISOString(),
    version: '1.0',
    userData: data,
    allCustomModels: data.customModels,
    meta: {
      totalBookmarked: data.bookmarks.length,
      totalNotes: Object.keys(data.notes).length,
      totalCustomModels: data.customModels.length,
      catalogCount: allModels.length
    }
  };
  return JSON.stringify(exportPayload, null, 2);
}

export function importUserDataJSON(jsonStr: string): UserPersonalData | null {
  try {
    const parsed = JSON.parse(jsonStr);
    if (parsed.userData) {
      return {
        bookmarks: Array.isArray(parsed.userData.bookmarks) ? parsed.userData.bookmarks : [],
        notes: parsed.userData.notes || {},
        customModels: Array.isArray(parsed.userData.customModels) ? parsed.userData.customModels : []
      };
    }
    return null;
  } catch (err) {
    console.error('Failed to import JSON data:', err);
    return null;
  }
}
