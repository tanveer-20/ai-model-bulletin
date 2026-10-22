import { describe, expect, it } from 'vitest';
import {
  CREATORS,
  creatorForSourceId,
  creatorIdForName,
  creatorIdForNamespace,
  getCreator,
} from '../creators';
import { displayName } from '../catalog/legacy';
import type { ModelEntry } from '../../types/model';

describe('creator registry', () => {
  it('gives every creator a unique id and a colour', () => {
    const ids = CREATORS.map((creator) => creator.id);
    expect(new Set(ids).size).toBe(ids.length);

    for (const creator of CREATORS) {
      expect(creator.color).toMatch(/^#[0-9A-Fa-f]{6}$/);
      expect(creator.displayName.length).toBeGreaterThan(0);
    }
  });

  it('resolves a creator from the source namespace, not from the name', () => {
    expect(creatorIdForNamespace('meta/')).toBe('meta');
    expect(creatorIdForNamespace('meta-llama/')).toBe('meta');
    expect(creatorIdForNamespace('openai/')).toBe('openai');
    expect(creatorIdForNamespace('mistralai/')).toBe('mistral');
    expect(creatorIdForNamespace('qwen/')).toBe('alibaba');
    expect(creatorIdForNamespace('moonshotai/')).toBe('moonshot');
    expect(creatorIdForNamespace('x-ai/')).toBe('xai');
  });

  it('resolves a creator for a full source id', () => {
    expect(creatorForSourceId('meta/muse-wonder').id).toBe('meta');
    expect(creatorForSourceId('anthropic/claude-fable-5').id).toBe('anthropic');
    expect(creatorForSourceId('google/gemini-3.7-flash').id).toBe('google');
  });

  it('makes an unknown namespace its own creator, not a bucket', () => {
    const elorian = creatorForSourceId('elorian/glimpse');
    expect(creatorIdForNamespace('elorian/')).toBe('elorian');
    expect(elorian.id).toBe('elorian');
    // The upstream name's own vendor line is the label when the name carries one.
    expect(creatorForSourceId('liquidai/lfm-2.5', 'LiquidAI: LFM-2.5 24B A2B').displayName).toBe('LiquidAI');
    // Without one, the prettified slug says who it is.
    expect(creatorForSourceId('~unbiased/pareto-latest', 'Pareto Latest').displayName).toBe('Unbiased');
    // And it does not borrow a brand colour.
    expect(elorian.color).toBe('var(--text-muted)');
    // Unnamespaced sources still fall back to the community bucket.
    expect(creatorForSourceId('loose-model-name', 'Something Untracked').id).toBe('community');
  });

  it('unifies the legacy spellings that used to split one lab in two', () => {
    // The catalog used to contain both "Meta" and "Meta AI", and both
    // "Alibaba" and "Alibaba Cloud", because they were separate strings.
    expect(creatorIdForName('Meta')).toBe('meta');
    expect(creatorIdForName('Meta AI')).toBe('meta');
    expect(creatorIdForName('Alibaba')).toBe('alibaba');
    expect(creatorIdForName('Alibaba Cloud')).toBe('alibaba');
    expect(creatorIdForName('Moonshot')).toBe('moonshot');
    expect(creatorIdForName('Mistral')).toBe('mistral');
    expect(creatorIdForName('Other / Open Source')).toBe('community');
  });

  it('never returns a missing creator', () => {
    expect(getCreator('does-not-exist').id).toBe('community');
    expect(getCreator('meta').displayName).toBe('Meta AI');
  });

  it('prefers the namespace over the display name', () => {
    // A model published by Meta but named after something else is still Meta's.
    expect(creatorForSourceId('meta/gpt-4-clone', 'GPT Clone').id).toBe('meta');
  });
});

describe('displayName', () => {
  const entry = (name: string, creator: string): ModelEntry =>
    ({ name, creator } as unknown as ModelEntry);

  it('drops the maker prefix that restates the creator column', () => {
    expect(displayName(entry('DeepSeek: DeepSeek V4.1 Flash', 'DeepSeek'))).toBe('DeepSeek V4.1 Flash');
    expect(displayName(entry('MiniMax: MiniMax M3.1 Flash (free)', 'MiniMax'))).toBe('MiniMax M3.1 Flash');
    // Alias spellings of one lab ("Meta" / "Meta AI") count as the same maker.
    expect(displayName(entry('Meta: Muse Spark Open', 'Meta AI'))).toBe('Muse Spark Open');
  });

  it('matches the prefix loosely, so differing punctuation and case still strip', () => {
    expect(displayName(entry('XingChen: Xing4.0 29B A4B (free)', 'XingChen'))).toBe('Xing4.0 29B A4B');
    expect(displayName(entry('liquid ai: Whisperer', 'Liquid AI'))).toBe('Whisperer');
  });

  it('drops the free-endpoint suffix; pricing already says it', () => {
    expect(displayName(entry('Nemotron 3.5 Super VL (free)', 'NVIDIA'))).toBe('Nemotron 3.5 Super VL');
  });

  it('keeps names whose colon is not a maker prefix', () => {
    expect(displayName(entry('NetHack: Ascended', 'Unbiased'))).toBe('NetHack: Ascended');
    expect(displayName(entry('Pareto Latest', 'Unbiased'))).toBe('Pareto Latest');
  });
});
