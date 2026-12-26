import { describe, expect, it } from 'vitest';
import { buildShowdownPresets } from '../presets';
import { makeModel } from '../../../test/factories';
import type { ModelEntry } from '../../../types/model';

const price = (input: number, output: number) => ({
  inputPer1M: input,
  outputPer1M: output,
  isFreeTier: false,
  freeTierDetails: '',
});

const catalogue: ModelEntry[] = [
  makeModel('gpt-old', {
    creator: 'OpenAI',
    releaseDate: '2026-01-01',
    scores: [{ benchmark: 'sweBench', value: 60 }],
    pricing: price(10, 40),
  }),
  makeModel('gpt-new', {
    creator: 'OpenAI',
    releaseDate: '2026-11-01',
    scores: [{ benchmark: 'sweBench', value: 80 }],
    pricing: price(10, 40),
  }),
  makeModel('gpt-unmeasured', { creator: 'OpenAI', releaseDate: '2026-12-01', benchmarks: {} }),
  makeModel('claude', {
    creator: 'Anthropic',
    releaseDate: '2026-10-01',
    scores: [{ benchmark: 'sweBench', value: 85 }],
    pricing: price(3, 15),
  }),
  makeModel('gemini', {
    creator: 'Google',
    releaseDate: '2026-09-01',
    scores: [{ benchmark: 'gpqa', value: 70 }],
    pricing: price(0.1, 0.4),
  }),
  makeModel('kimi', {
    creator: 'Moonshot AI',
    categories: ['open-weight'],
    scores: [{ benchmark: 'sweBench', value: 70 }],
    pricing: price(0.5, 2),
  }),
  makeModel('qwen', { creator: 'Alibaba Cloud', categories: ['open-weight'], benchmarks: {} }),
];

const preset = (id: string) => buildShowdownPresets(catalogue).find((p) => p.id === id)!.modelIds;

describe('buildShowdownPresets', () => {
  it('stages only releases that exist in the catalogue', () => {
    const ids = new Set(catalogue.map((m) => m.id));
    for (const p of buildShowdownPresets(catalogue)) {
      expect(p.modelIds.length).toBeGreaterThan(0);
      for (const id of p.modelIds) expect(ids.has(id)).toBe(true);
    }
  });

  it('picks the newest measured release from each frontier lab', () => {
    expect(preset('frontier')).toEqual(['gpt-new', 'claude', 'gemini']);
  });

  it('ranks code by SWE-bench and open weights measured-first', () => {
    expect(preset('coding')).toEqual(['claude', 'gpt-new', 'kimi']);
    expect(preset('open-weight')).toEqual(['kimi', 'qwen']);
  });

  it('ranks cost by blended price among measured, priced releases', () => {
    expect(preset('speed-cost')).toEqual(['gemini', 'kimi', 'claude']);
  });
});
