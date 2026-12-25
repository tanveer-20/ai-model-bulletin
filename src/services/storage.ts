import type { UserPersonalData, ModelEntry } from '../types/model';

const STORAGE_KEY = 'frontier_radar_user_data_v3';
const LEGACY_STORAGE_KEY = 'frontier_radar_user_data_v2';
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

/**
 * Is this shaped like a model the interface can render?
 *
 * A backup file is user-supplied and may come from an older version of the
 * app. A single malformed entry used to be enough to break every screen that
 * reads `pricing` or `benchmarks`, so entries are checked before they are
 * accepted.
 */
export function isUsableModel(value: unknown): value is ModelEntry {
  if (!value || typeof value !== 'object') return false;

  const model = value as Partial<ModelEntry>;
  if (typeof model.id !== 'string' || !model.id) return false;
  if (typeof model.name !== 'string') return false;

  const pricing = model.pricing as Partial<ModelEntry['pricing']> | undefined;
  // A price may be absent: `null` means the release has no published price,
  // which is different from a price of zero.
  const priceIsUsable = (value: unknown) => value === null || typeof value === 'number';
  if (
    !pricing ||
    !priceIsUsable(pricing.inputPer1M) ||
    !priceIsUsable(pricing.outputPer1M)
  ) {
    return false;
  }

  const specs = model.specs as Partial<ModelEntry['specs']> | undefined;
  if (!specs || typeof specs.contextWindowTokens !== 'number') return false;

  return true;
}

/** Fill in what a usable entry leaves out, so every screen can read it. */
function completeModel(model: ModelEntry): ModelEntry {
  const list = <T>(value: T[] | undefined): T[] => (Array.isArray(value) ? value : []);
  const text = (value: unknown) => (typeof value === 'string' ? value : '');
  return {
    ...model,
    creator: text(model.creator) || 'Open Community',
    creatorLogoColor: text(model.creatorLogoColor) || 'var(--ink2)',
    version: text(model.version),
    releaseDate: text(model.releaseDate),
    releaseDateFormatted: text(model.releaseDateFormatted),
    predecessor: text(model.predecessor),
    badge: text(model.badge),
    headline: text(model.headline),
    categories: list(model.categories),
    summaryPoints: list(model.summaryPoints),
    strengths: list(model.strengths),
    weaknesses: list(model.weaknesses),
    bestFor: list(model.bestFor),
    beatsPredecessor: {
      highlight: text(model.beatsPredecessor?.highlight),
      keyGains: list(model.beatsPredecessor?.keyGains),
      benchmarkDelta: text(model.beatsPredecessor?.benchmarkDelta),
    },
    competesWithFrontier: {
      stance: text(model.competesWithFrontier?.stance),
      vsAnthropic: text(model.competesWithFrontier?.vsAnthropic),
      vsOpenAI: text(model.competesWithFrontier?.vsOpenAI),
      keyDifferentiator: text(model.competesWithFrontier?.keyDifferentiator),
    },
    specs: {
      ...model.specs,
      parameters: text(model.specs.parameters),
      architecture: text(model.specs.architecture),
      contextWindowDisplay: text(model.specs.contextWindowDisplay),
      maxOutputTokens: Number(model.specs.maxOutputTokens) || 0,
      reasoningCapability: model.specs.reasoningCapability ?? 'Standard',
      modality: text(model.specs.modality),
      license: text(model.specs.license),
    },
    pricing: {
      ...model.pricing,
      isFreeTier: Boolean(model.pricing.isFreeTier),
      freeTierDetails: text(model.pricing.freeTierDetails),
    },
    benchmarks: model.benchmarks && typeof model.benchmarks === 'object' ? model.benchmarks : {},
    links: model.links && typeof model.links === 'object' ? model.links : {},
  };
}

function sanitizeUserData(
  value: unknown,
  { fallbackToDefaults }: { fallbackToDefaults: boolean }
): UserPersonalData | null {
  if (!value || typeof value !== 'object') return null;

  const raw = value as Partial<UserPersonalData>;

  const bookmarks = Array.isArray(raw.bookmarks)
    ? raw.bookmarks.filter((id): id is string => typeof id === 'string')
    : fallbackToDefaults
      ? DEFAULT_DATA.bookmarks
      : [];

  const notes: UserPersonalData['notes'] = {};
  if (raw.notes && typeof raw.notes === 'object') {
    for (const [modelId, note] of Object.entries(raw.notes)) {
      if (!note || typeof note !== 'object') continue;
      const candidate = note as { note?: unknown; rating?: unknown; customTags?: unknown; updatedAt?: unknown };
      notes[modelId] = {
        note: typeof candidate.note === 'string' ? candidate.note : '',
        rating: typeof candidate.rating === 'number' ? candidate.rating : undefined,
        customTags: Array.isArray(candidate.customTags)
          ? candidate.customTags.filter((tag): tag is string => typeof tag === 'string')
          : undefined,
        updatedAt: typeof candidate.updatedAt === 'string' ? candidate.updatedAt : new Date().toISOString(),
      };
    }
  }

  const customModels = Array.isArray(raw.customModels)
    ? raw.customModels.filter(isUsableModel).map(completeModel)
    : [];

  return { bookmarks, notes, customModels };
}

/**
 * Read the stored data, migrating it forward if it is on an older version.
 *
 * The v2 payload holds real user data, so it is *migrated*, not discarded.
 */
export function loadUserData(): UserPersonalData {
  try {
    // Purge caches that are not user data.
    if (localStorage.getItem(OLD_STORAGE_KEY)) {
      localStorage.removeItem(OLD_STORAGE_KEY);
    }
    if (localStorage.getItem('frontier_radar_synced_models_v1')) {
      localStorage.removeItem('frontier_radar_synced_models_v1');
    }
    if (localStorage.getItem('frontier_radar_synced_models_v2')) {
      localStorage.removeItem('frontier_radar_synced_models_v2');
    }

    const current = localStorage.getItem(STORAGE_KEY);
    if (current) {
      const parsed = sanitizeUserData(JSON.parse(current), { fallbackToDefaults: true });
      return parsed ?? DEFAULT_DATA;
    }

    // Migrate from v2 if there is data there.
    const legacy = localStorage.getItem(LEGACY_STORAGE_KEY);
    if (legacy) {
      const parsed = sanitizeUserData(JSON.parse(legacy), { fallbackToDefaults: true });
      if (parsed) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(parsed));
        localStorage.removeItem(LEGACY_STORAGE_KEY);
        return parsed;
      }
      localStorage.removeItem(LEGACY_STORAGE_KEY);
    }

    return DEFAULT_DATA;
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
    version: '2.0',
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

export interface ImportResult {
  data: UserPersonalData | null;
  /** Models that were present but could not be used. */
  rejectedModels: number;
  reason?: string;
}

/**
 * Import a backup.
 *
 * Malformed models are dropped rather than imported, so a partially corrupt
 * file cannot break the application. The count of what was dropped is
 * returned so the interface can say so.
 */
export function importUserDataJSON(jsonStr: string): ImportResult {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonStr);
  } catch (err) {
    console.error('Failed to import JSON data:', err);
    return { data: null, rejectedModels: 0, reason: 'The file is not valid JSON.' };
  }

  if (!parsed || typeof parsed !== 'object' || !('userData' in parsed)) {
    return { data: null, rejectedModels: 0, reason: 'The file is not a FrontierRadar backup.' };
  }

  const userData = (parsed as { userData: unknown }).userData;
  // Restoring replaces everything, so a file with nothing in it is refused
  // rather than taken as an instruction to erase.
  const holdsSomething =
    userData !== null &&
    typeof userData === 'object' &&
    ('bookmarks' in userData || 'notes' in userData || 'customModels' in userData);
  if (!holdsSomething) {
    return { data: null, rejectedModels: 0, reason: 'The file does not contain any user data.' };
  }
  const sanitized = sanitizeUserData(userData, { fallbackToDefaults: false });
  if (!sanitized) {
    return { data: null, rejectedModels: 0, reason: 'The file does not contain any user data.' };
  }

  const rawModels = (userData as { customModels?: unknown }).customModels;
  const rejectedModels = Array.isArray(rawModels)
    ? rawModels.filter((model) => !isUsableModel(model)).length
    : 0;

  return { data: sanitized, rejectedModels };
}
