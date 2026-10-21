import { describe, expect, it } from 'vitest';
import { fuzzyMatch, matchKind, rankByMatch } from '../fuzzy';

describe('matchKind', () => {
  it('recognises a prefix', () => {
    expect(matchKind('gpt', 'GPT-5.6 Sol')).toBe('prefix');
  });

  it('recognises a word inside the target', () => {
    expect(matchKind('sol', 'GPT-5.6 Sol')).toBe('word');
    expect(matchKind('anthropic', 'Anthropic: Claude Fable 5')).toBe('prefix');
    expect(matchKind('claude', 'Anthropic: Claude Fable 5')).toBe('word');
  });

  it('recognises a scattered subsequence', () => {
    expect(matchKind('gpt5', 'GPT-5.6 Sol')).toBe('subsequence');
    expect(matchKind('cfa', 'Claude Fable 5')).toBe('subsequence');
    expect(matchKind('cl5', 'Claude Fable 5')).toBe('subsequence');
  });

  it('rejects a query whose letters are not in order', () => {
    // There is no "s" in "Claude Fable 5" at all.
    expect(matchKind('cfs', 'Claude Fable 5')).toBe('none');
  });

  it('rejects a target that does not contain the query', () => {
    expect(matchKind('zzz', 'GPT-5.6 Sol')).toBe('none');
  });

  it('matches everything for an empty query', () => {
    expect(matchKind('', 'anything')).toBe('prefix');
    expect(fuzzyMatch('  ', 'anything')).toBe(true);
  });
});

describe('fuzzyMatch', () => {
  it('is case insensitive', () => {
    expect(fuzzyMatch('gpt', 'gpt-5.6 sol')).toBe(true);
    expect(fuzzyMatch('GPT', 'gpt-5.6 sol')).toBe(true);
  });
});

describe('rankByMatch', () => {
  const items = ['DeepSeek: DeepSeek V4.1 Flash', 'GPT-5.6 Sol', 'Claude Fable 5', 'Gemini 3.7 Flash'];

  it('puts the prefix first', () => {
    expect(rankByMatch('gpt', items, (item) => item)[0]).toBe('GPT-5.6 Sol');
  });

  it('drops the targets that do not match', () => {
    const ranked = rankByMatch('claude', items, (item) => item);
    expect(ranked).toEqual(['Claude Fable 5']);
  });

  it('keeps the original order when the query is empty', () => {
    expect(rankByMatch('', items, (item) => item)).toEqual(items);
  });

  it('keeps the original order between equally good matches', () => {
    const tied = ['Aaa Sol', 'Bbb Sol'];
    expect(rankByMatch('sol', tied, (item) => item)).toEqual(tied);
  });
});
