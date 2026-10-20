import { describe, expect, it } from 'vitest';
import { composeCatalog } from '../compose';
import { makeModel as model } from '../../../test/factories';
import type { ModelEntry } from '../../../types/model';

const NOW = new Date('2026-10-21T12:00:00.000Z');
const ids = (models: ModelEntry[]) => models.map((m) => m.id);

describe('composeCatalog', () => {
  it('returns the bundled catalog when no other source has entries', () => {
    const result = composeCatalog({
      bundled: [model('bundled-a'), model('bundled-b')],
      now: NOW,
    });

    expect(ids(result)).toEqual(['bundled-a', 'bundled-b']);
  });

  it('keeps the bundled catalog when the remote catalogue also has rows', () => {
    // The defect this replaces: the bundled catalogue was dropped whenever
    // the remote catalogue returned anything at all, so a partially seeded
    // database emptied the app.
    const result = composeCatalog({
      remote: [model('remote-only')],
      bundled: [model('bundled-a'), model('bundled-b')],
      now: NOW,
    });

    expect(ids(result)).toEqual(['bundled-a', 'bundled-b', 'remote-only']);
  });

  it('lets remote models override a bundled model with the same id', () => {
    const result = composeCatalog({
      remote: [model('shared', { name: 'Remote version' })],
      bundled: [model('shared', { name: 'Bundled version' })],
      now: NOW,
    });

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('Remote version');
  });

  it('lets a custom model override everything else with the same id', () => {
    const result = composeCatalog({
      custom: [model('shared', { name: 'My version' })],
      remote: [model('shared', { name: 'Remote version' })],
      synced: [model('shared', { name: 'Synced version' })],
      bundled: [model('shared', { name: 'Bundled version' })],
      now: NOW,
    });

    expect(result).toHaveLength(1);
    expect(result[0].name).toBe('My version');
  });

  it('keeps entries from every source that has a distinct id', () => {
    const result = composeCatalog({
      custom: [model('custom-only')],
      remote: [model('remote-only')],
      synced: [model('synced-only')],
      bundled: [model('bundled-only')],
      now: NOW,
    });

    expect(ids(result).sort()).toEqual(
      ['bundled-only', 'custom-only', 'remote-only', 'synced-only'].sort()
    );
  });

  it('returns an empty catalog when no source has entries', () => {
    expect(composeCatalog({ now: NOW })).toEqual([]);
  });

  it('marks a release as new for 30 days after it shipped', () => {
    const recent = model('recent', { releaseDate: '2026-10-05' });
    const old = model('old', { releaseDate: '2026-06-01' });

    const result = composeCatalog({ custom: [recent, old], now: NOW });

    expect(result.find((m) => m.id === 'recent')?.isNew).toBe(true);
    expect(result.find((m) => m.id === 'old')?.isNew).toBe(false);
  });

  it('overrides a hand-set "new" flag that the release date contradicts', () => {
    const stale = model('stale', { releaseDate: '2026-01-01', isNew: true });

    const result = composeCatalog({ custom: [stale], now: NOW });

    expect(result[0].isNew).toBe(false);
  });
});
