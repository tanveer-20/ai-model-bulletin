import { describe, expect, it } from 'vitest';
import { catalogueStatus, showsFreshnessBadge } from '../status';
import { makeModel, makeSyncedModel } from '../../../test/factories';

describe('catalogueStatus', () => {
  it('is live when a release was read during this session', () => {
    const live = makeSyncedModel('synced-a', { origin: 'live' });

    expect(catalogueStatus([live]).state).toBe('live');
    expect(catalogueStatus([live]).label).toBe('Live reading');
  });

  it('is a cached reading when everything was restored from a cache', () => {
    const cached = makeSyncedModel('synced-a', { origin: 'cached' });

    const status = catalogueStatus([cached], '09:30 AM');

    expect(status.state).toBe('cached');
    expect(status.label).toBe('Cached reading, read at 09:30 AM');
  });

  it('says when it was read only if it was', () => {
    const cached = makeSyncedModel('synced-a', { origin: 'cached' });

    expect(catalogueStatus([cached]).label).toBe('Cached reading');
  });

  it('is the curated catalogue when that is all there is', () => {
    const curated = makeModel('gpt-5-6-sol');

    expect(catalogueStatus([curated]).state).toBe('curated');
    expect(catalogueStatus([curated]).label).toBe('Curated catalogue');
  });

  it('prefers the freshest state in the list', () => {
    const status = catalogueStatus([
      makeSyncedModel('synced-a', { origin: 'cached' }),
      makeSyncedModel('synced-b', { origin: 'live' }),
    ]);

    expect(status.state).toBe('live');
  });
});

describe('showsFreshnessBadge', () => {
  const live = makeSyncedModel('synced-a', { origin: 'live' });
  const cached = makeSyncedModel('synced-b', { origin: 'cached' });
  const curated = makeModel('gpt-5-6-sol');

  it('says nothing when every release is in the same state', () => {
    expect(showsFreshnessBadge(cached, 'cached')).toBe(false);
    expect(showsFreshnessBadge(live, 'live')).toBe(false);
  });

  it('marks the release that differs from the rest', () => {
    expect(showsFreshnessBadge(live, 'cached')).toBe(true);
    expect(showsFreshnessBadge(cached, 'live')).toBe(true);
  });

  it('says nothing for a release with no state of its own', () => {
    expect(showsFreshnessBadge(curated, 'live')).toBe(false);
    expect(showsFreshnessBadge(curated, 'cached')).toBe(false);
  });
});
