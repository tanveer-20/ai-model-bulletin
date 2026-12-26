import { describe, expect, it } from 'vitest';
import { makeModel, makeSyncedModel } from '../../../test/factories';
import snapshot from '../../../data/liveSyncedCatalog.json';
import { INITIAL_MODELS } from '../../../data/modelsData';
import type { ModelEntry } from '../../../types/model';
import { composeCatalog } from '../../catalog/compose';
import { withCuratedProvenance } from '../../catalog/curated';
import { attachScores, sourceIdOf } from '../attach';
import { CURATED_SOURCE_IDS } from '../curatedIds';
import { headline, scoreGroups, settingLabel, sourceText } from '../present';
import type { ScoreFile } from '../types';

const FILE: ScoreFile = {
  feeds: { index: { checkedAt: '2026-12-26', count: 1 }, gpqa: { checkedAt: '2026-12-26', count: 2 } },
  models: {
    'moonshotai/kimi-k3': [
      { benchmark: 'index', value: 160.6, low: 158, high: 163 },
      { benchmark: 'gpqa', value: 80, setting: 'max', measuredAt: '2026-08-06' },
      { benchmark: 'gpqa', value: 90.5, setting: 'xhigh', measuredAt: '2026-07-01' },
    ],
  },
};

describe('attachScores', () => {
  const link = { openRouter: 'https://openrouter.ai/moonshotai/kimi-k3:free' };

  it.each([
    ['a curated entry', makeModel('kimi-k3')],
    ['a synced entry', makeSyncedModel('synced-x', { stableId: 'openrouter:moonshotai/kimi-k3' })],
    ['a database row, which has no stable id', makeSyncedModel('synced-moonshotai-kimi-k3', { links: link })],
  ])('finds the scores of %s', (_, model) => {
    expect(sourceIdOf(model)).toBe('moonshotai/kimi-k3');
    expect(attachScores([model], FILE)[0].scores).toHaveLength(3);
  });

  it('leaves a release nobody scored, and one the reader added, as they are', () => {
    const models = [makeModel('unscored'), makeModel('kimi-k3', { isUserAdded: true })];
    expect(attachScores(models, FILE)).toEqual(models);
  });
});

describe('CURATED_SOURCE_IDS', () => {
  const synced = snapshot as unknown as ModelEntry[];

  it('names only curated releases', () => {
    const ids = INITIAL_MODELS.map(({ id }) => id);
    expect(Object.keys(CURATED_SOURCE_IDS).filter((id) => !ids.includes(id))).toEqual([]);
  });

  it('agrees with the synced copy that is folded into each curated release', () => {
    const listed = new Set(
      composeCatalog({ custom: [], remote: [], bundled: withCuratedProvenance(INITIAL_MODELS), synced }).map(
        ({ stableId }) => stableId
      )
    );
    const folded = synced.filter(({ stableId }) => !listed.has(stableId)).map((model) => sourceIdOf(model));
    expect(folded.length).toBeGreaterThan(0);
    expect(folded.filter((id) => !Object.values(CURATED_SOURCE_IDS).includes(id!))).toEqual([]);
  });
});

describe('scoreGroups', () => {
  const [kimi] = attachScores([makeModel('kimi-k3')], FILE);

  it('shows every setting, highest score first', () => {
    const gpqa = scoreGroups(kimi).find((group) => group.id === 'gpqa')!;
    expect(gpqa.lines.map(({ text, setting }) => `${text} ${setting}`)).toEqual(['90.5% xhigh', '80% max']);
  });

  it('dates a result by its test, and says so when only the reading day is known', () => {
    const now = new Date(2026, 11, 26);
    const [index, gpqa] = scoreGroups(kimi);
    expect(sourceText(index, index.lines[0], now)).toBe('Epoch AI, read 26 Dec');
    expect(sourceText(gpqa, gpqa.lines[1], now)).toBe('Epoch AI, measured 6 Aug');
  });

  it("keeps a lab's own figure apart from an independent one", () => {
    const model = {
      ...kimi,
      benchmarks: {
        gpqaDiamond: { value: 93, label: 'GPQA Diamond', source: 'Moonshot AI', observedAt: '2026-10-21' },
      },
    };
    const reported = scoreGroups(model).at(-1)!;
    expect(reported.id).toBe('reported:GPQA Diamond');
    expect(sourceText(reported, reported.lines[0], new Date(2026, 11, 26))).toBe(
      'Reported by Moonshot AI, read 21 Oct'
    );
  });

  it('ignores the copies of collected results that stored releases still carry', () => {
    const stored = makeSyncedModel('synced-old', { benchmarks: { gpqaDiamond: { value: 70, source: 'Epoch AI' } } });
    expect(headline(stored)).toBeNull();
  });

  it('never shows a reading without a number', () => {
    const broken = makeModel('broken', { benchmarks: { sweBench: { value: undefined as unknown as number } } });
    expect(scoreGroups(broken)).toEqual([]);
  });
});

describe('settingLabel', () => {
  it('says each kind of setting in words', () => {
    expect(['xhigh', '32k', 'none', 'high, 32k'].map(settingLabel)).toEqual([
      'xhigh effort',
      '32k thinking tokens',
      'no reasoning',
      'high effort, 32k thinking tokens',
    ]);
  });
});
