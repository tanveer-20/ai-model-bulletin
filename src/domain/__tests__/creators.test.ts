import { describe, expect, it } from 'vitest';
import {
  CREATORS,
  creatorForSourceId,
  creatorIdForName,
  creatorIdForNamespace,
  getCreator,
} from '../creators';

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

  it('falls back to the community bucket for unknown namespaces', () => {
    expect(creatorIdForNamespace('elorian/')).toBe('community');
    expect(creatorForSourceId('elorian/glimpse').id).toBe('community');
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
