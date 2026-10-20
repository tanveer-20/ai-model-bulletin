// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  exportUserDataJSON,
  importUserDataJSON,
  loadUserData,
  saveUserData,
} from '../storage';
import type { ModelEntry, UserPersonalData } from '../../types/model';

const STORAGE_KEY = 'frontier_radar_user_data_v2';

function sampleModel(id: string): ModelEntry {
  return {
    id,
    name: id,
    creator: 'Test Lab',
    creatorLogoColor: '#000000',
    version: '1.0',
    releaseDate: '2026-01-01',
    releaseDateFormatted: 'Jan 1, 2026',
    predecessor: 'None',
    badge: 'Test',
    categories: [],
    headline: 'Test model',
    summaryPoints: [],
    beatsPredecessor: { highlight: '', keyGains: [], benchmarkDelta: '' },
    competesWithFrontier: { stance: '', vsAnthropic: '', vsOpenAI: '', keyDifferentiator: '' },
    specs: {
      parameters: '',
      architecture: '',
      contextWindowTokens: 128000,
      contextWindowDisplay: '128k tokens',
      maxOutputTokens: 8192,
      reasoningCapability: 'Standard',
      modality: 'Text',
      license: 'MIT',
    },
    pricing: { inputPer1M: 1, outputPer1M: 2, isFreeTier: false, freeTierDetails: '' },
    benchmarks: {},
    strengths: [],
    weaknesses: [],
    bestFor: [],
    links: {},
  };
}

describe('loadUserData', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('returns the seeded defaults when nothing is stored', () => {
    const data = loadUserData();

    expect(data.bookmarks.length).toBeGreaterThan(0);
    expect(Object.keys(data.notes).length).toBeGreaterThan(0);
    expect(data.customModels).toEqual([]);
  });

  it('returns stored data unchanged', () => {
    const stored: UserPersonalData = {
      bookmarks: ['a'],
      notes: { a: { note: 'hi', rating: 4, customTags: ['x'], updatedAt: '2026-01-01T00:00:00.000Z' } },
      customModels: [sampleModel('custom-1')],
    };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(stored));

    const data = loadUserData();

    expect(data.bookmarks).toEqual(['a']);
    expect(data.notes.a.note).toBe('hi');
    expect(data.customModels).toHaveLength(1);
  });

  it('falls back to the default bookmarks when the stored value is not an array', () => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ bookmarks: 'not-an-array', notes: {}, customModels: [] }));

    const data = loadUserData();

    expect(Array.isArray(data.bookmarks)).toBe(true);
    expect(data.bookmarks.length).toBeGreaterThan(0);
  });

  it('purges legacy cache keys on read', () => {
    localStorage.setItem('frontier_radar_user_data_v1', '{}');
    localStorage.setItem('frontier_radar_synced_models_v1', '[]');
    localStorage.setItem('frontier_radar_synced_models_v2', '[]');

    loadUserData();

    expect(localStorage.getItem('frontier_radar_user_data_v1')).toBeNull();
    expect(localStorage.getItem('frontier_radar_synced_models_v1')).toBeNull();
    expect(localStorage.getItem('frontier_radar_synced_models_v2')).toBeNull();
  });

  it('returns the defaults when the stored payload is corrupt', () => {
    localStorage.setItem(STORAGE_KEY, '{not json');

    const data = loadUserData();

    expect(data.bookmarks.length).toBeGreaterThan(0);
  });
});

describe('saveUserData', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('round-trips through loadUserData', () => {
    const data: UserPersonalData = {
      bookmarks: ['x', 'y'],
      notes: { x: { note: 'n', rating: 5, customTags: ['t'], updatedAt: '2026-01-01T00:00:00.000Z' } },
      customModels: [],
    };

    saveUserData(data);
    const loaded = loadUserData();

    expect(loaded.bookmarks).toEqual(['x', 'y']);
    expect(loaded.notes.x.rating).toBe(5);
  });
});

describe('exportUserDataJSON', () => {
  it('includes the user data and a metadata summary', () => {
    const data: UserPersonalData = {
      bookmarks: ['a'],
      notes: { a: { note: 'n', updatedAt: '2026-01-01T00:00:00.000Z' } },
      customModels: [sampleModel('c1')],
    };

    const parsed = JSON.parse(exportUserDataJSON(data, [sampleModel('c1')]));

    expect(parsed.version).toBe('1.0');
    expect(parsed.userData.bookmarks).toEqual(['a']);
    expect(parsed.meta.totalBookmarked).toBe(1);
    expect(parsed.meta.totalNotes).toBe(1);
    expect(parsed.meta.totalCustomModels).toBe(1);
    expect(parsed.meta.catalogCount).toBe(1);
    expect(typeof parsed.exportDate).toBe('string');
  });
});

describe('importUserDataJSON', () => {
  it('round-trips an exported payload', () => {
    const original: UserPersonalData = {
      bookmarks: ['a'],
      notes: { a: { note: 'n', updatedAt: '2026-01-01T00:00:00.000Z' } },
      customModels: [],
    };

    const parsed = importUserDataJSON(exportUserDataJSON(original, []));

    expect(parsed?.bookmarks).toEqual(['a']);
    expect(parsed?.notes.a.note).toBe('n');
  });

  it('returns null for malformed JSON', () => {
    expect(importUserDataJSON('{not json')).toBeNull();
  });

  it('returns null when the payload has no userData key', () => {
    expect(importUserDataJSON('{"version":"1.0"}')).toBeNull();
  });

  it('substitutes empty collections when individual fields are missing', () => {
    const parsed = importUserDataJSON('{"userData":{"notes":{"a":{"note":"n"}}}}');

    expect(parsed?.bookmarks).toEqual([]);
    expect(parsed?.customModels).toEqual([]);
  });
});
