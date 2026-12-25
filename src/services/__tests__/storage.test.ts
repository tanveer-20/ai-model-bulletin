// @vitest-environment jsdom
import { beforeEach, describe, expect, it } from 'vitest';
import {
  exportUserDataJSON,
  importUserDataJSON,
  loadUserData,
  saveUserData,
} from '../storage';
import type { UserPersonalData } from '../../types/model';
import { makeModel } from '../../test/factories';

const STORAGE_KEY = 'frontier_radar_user_data_v3';

const sampleModel = makeModel;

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

    expect(parsed.version).toBe('2.0');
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

    const result = importUserDataJSON(exportUserDataJSON(original, []));

    expect(result.data?.bookmarks).toEqual(['a']);
    expect(result.data?.notes.a.note).toBe('n');
    expect(result.rejectedModels).toBe(0);
  });

  it('reports malformed JSON instead of throwing', () => {
    const result = importUserDataJSON('{not json');

    expect(result.data).toBeNull();
    expect(result.reason).toBeTruthy();
  });

  it('reports a file that is not a backup', () => {
    const result = importUserDataJSON('{"version":"1.0"}');

    expect(result.data).toBeNull();
    expect(result.reason).toBeTruthy();
  });

  it('substitutes empty collections when individual fields are missing', () => {
    const result = importUserDataJSON('{"userData":{"notes":{"a":{"note":"n"}}}}');

    expect(result.data?.bookmarks).toEqual([]);
    expect(result.data?.customModels).toEqual([]);
  });

  it('drops a model that the interface could not render', () => {
    const broken = { id: 'broken', name: 'Broken' };
    const result = importUserDataJSON(
      JSON.stringify({
        userData: {
          bookmarks: [],
          notes: {},
          customModels: [broken, { ...makeModel('good') }],
        },
      })
    );

    expect(result.data?.customModels.map((m) => m.id)).toEqual(['good']);
    expect(result.rejectedModels).toBe(1);
  });

  it('drops a model whose pricing is missing', () => {
    const model = makeModel('no-pricing');
    delete (model as { pricing?: unknown }).pricing;

    const result = importUserDataJSON(
      JSON.stringify({ userData: { bookmarks: [], notes: {}, customModels: [model] } })
    );

    expect(result.data?.customModels).toEqual([]);
    expect(result.rejectedModels).toBe(1);
  });
});

describe('storage versioning', () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('migrates data written by the previous version rather than discarding it', () => {
    const legacy = {
      bookmarks: ['legacy-model'],
      notes: { 'legacy-model': { note: 'kept', updatedAt: '2026-01-01T00:00:00.000Z' } },
      customModels: [],
    };
    localStorage.setItem('frontier_radar_user_data_v2', JSON.stringify(legacy));

    const data = loadUserData();

    expect(data.bookmarks).toEqual(['legacy-model']);
    expect(data.notes['legacy-model'].note).toBe('kept');
    expect(localStorage.getItem('frontier_radar_user_data_v2')).toBeNull();
    expect(localStorage.getItem('frontier_radar_user_data_v3')).not.toBeNull();
  });
});

describe('a damaged backup', () => {
  it('fills in what a release leaves out, so every page can read it', () => {
    const bare = {
      id: 'custom-1',
      name: 'Bare',
      pricing: { inputPer1M: null, outputPer1M: null },
      specs: { contextWindowTokens: 0 },
    };
    const { data } = importUserDataJSON(JSON.stringify({ userData: { bookmarks: [], notes: {}, customModels: [bare] } }));
    expect(data?.customModels[0]).toMatchObject({ creator: 'Open Community', categories: [], benchmarks: {}, links: {} });
  });

  it('refuses a file with nothing in it instead of erasing what is there', () => {
    expect(importUserDataJSON('{"userData":{}}').data).toBeNull();
    expect(importUserDataJSON('{"userData":[]}').data).toBeNull();
  });
});
