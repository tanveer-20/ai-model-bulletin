import { describe, expect, it } from 'vitest';
import { placeResults, type Release } from '../match';
import type { RawResult } from '../sources';

const RELEASES: Release[] = [
  { id: 'openai/gpt-5.5', name: 'GPT-5.5', releasedAt: '2026-04-23' },
  { id: 'openai/gpt-5.5-pro', name: 'GPT-5.5 Pro', releasedAt: '2026-04-23' },
  { id: 'openai/gpt-5.4', name: 'GPT-5.4', releasedAt: '2026-03-05' },
  { id: 'anthropic/claude-fable-5', name: 'Claude Fable 5', releasedAt: '2026-06-09' },
  { id: 'anthropic/claude-fable-5.1', name: 'Claude Fable 5.1', releasedAt: '2026-08-20' },
  { id: 'qwen/qwen3.8-max-0902', name: 'Qwen3.8 Max (0902)', releasedAt: '2026-09-02' },
  { id: 'deepseek/deepseek-v4-pro', name: 'DeepSeek V4 Pro', releasedAt: '2026-04-24' },
  { id: 'deepseek/deepseek-v4-pro-0813', name: 'DeepSeek V4 Pro 0813', releasedAt: '2026-08-13' },
  { id: 'google/gemini-3.1-pro-preview', name: 'Gemini 3.1 Pro Preview', releasedAt: '2026-02-19' },
  { id: 'x-ai/grok-4.20', name: 'Grok 4.20', releasedAt: '2026-03-31' },
  { id: 'moonshotai/kimi-k3', name: 'Kimi K3', releasedAt: '2026-07-16' },
  { id: 'google/gemma-4-31b-it', name: 'Gemma 4 31B', releasedAt: '2026-04-02' },
  { id: 'meta/muse-glimmer-1.5', name: 'Muse Glimmer 1.5', releasedAt: '2026-12-18' },
  { id: 'mistralai/mistral-large-4-0', name: 'Mistral Large 4', releasedAt: '2026-10-06' },
];

const result = (name: string, more: Partial<RawResult> = {}): RawResult => ({
  name,
  benchmark: 'gpqa',
  value: 80,
  ...more,
});

/** The release and setting one published name lands on. */
function place(name: string): string | null {
  const { models } = placeResults([result(name)], RELEASES);
  const [id] = Object.keys(models);
  if (!id) return null;
  const { setting } = models[id][0];
  return setting ? `${id} at ${setting}` : id;
}

describe('placeResults', () => {
  it.each([
    ['gpt-5.5_xhigh', 'openai/gpt-5.5 at xhigh'],
    ['GPT-5.5 (High)', 'openai/gpt-5.5 at high'],
    ['gpt-5.5-pro_xhigh', 'openai/gpt-5.5-pro at xhigh'],
    ['gpt-5.4-2026-03-05_none', 'openai/gpt-5.4 at none'],
    ['claude-fable-5-1_max', 'anthropic/claude-fable-5.1 at max'],
    ['Claude Fable 5', 'anthropic/claude-fable-5'],
    ['Qwen3.8 Max (0902)', 'qwen/qwen3.8-max-0902'],
    ['qwen3.8-max-0902_xhigh', 'qwen/qwen3.8-max-0902 at xhigh'],
    ['deepseek-v4-pro_max', 'deepseek/deepseek-v4-pro at max'],
    ['DeepSeek-V4-Pro (High, 20260813)', 'deepseek/deepseek-v4-pro-0813 at high'],
    ['grok-4.20-0309-reasoning', 'x-ai/grok-4.20 at reasoning'],
    ['Kimi K3 (Max)', 'moonshotai/kimi-k3 at max'],
    ['gemma-4-31b-it_minimal', 'google/gemma-4-31b-it at minimal'],
    ['Muse-Glimmer-1.5-30B_xhigh', 'meta/muse-glimmer-1.5 at xhigh'],
    ['mistral-large-4-0_high', 'mistralai/mistral-large-4-0 at high'],
  ])('places %s', (name, expected) => {
    expect(place(name)).toBe(expected);
  });

  it.each([
    'gpt-5.5-instant',
    'gpt-5.5-pre-release_xhigh',
    'claude-fable-5-fallback_max',
    'Muse-Glimmer-1.5-30B-GGUF_xhigh',
    'kimi-k3-together_max',
    'Kimi K3 (NVFP4)',
    // The undated Qwen3.8 Max is an earlier model than the one dated 0902.
    'Qwen 3.8 Max',
    'gpt-5.4-2025-08-07',
    'Gemini 3.1 Pro',
    'GPT-5',
    // Epoch uses this name for a later version than the one listed.
    'Mistral Large 4',
  ])('does not guess at %s', (name) => {
    expect(place(name)).toBeNull();
    expect(placeResults([result(name)], RELEASES).unplaced).toHaveLength(1);
  });

  it('refuses a name that two releases share', () => {
    const twins: Release[] = [
      { id: 'a/widget-1', name: 'Widget' },
      { id: 'b/widget-2', name: 'Widget' },
    ];
    const { models, unplaced } = placeResults([result('Widget')], twins);
    expect(models).toEqual({});
    expect(unplaced[0].reason).toBe('two releases have this name');
  });

  it('keeps every setting of a release apart', () => {
    const { models } = placeResults([result('gpt-5.5_low'), result('gpt-5.5_xhigh', { value: 90 })], RELEASES);
    expect(models['openai/gpt-5.5'].map(({ setting, value }) => [setting, value])).toEqual([
      ['low', 80],
      ['xhigh', 90],
    ]);
  });

  it('settles a repeated result by its date, then its votes, and drops it when neither can', () => {
    const only = (...results: RawResult[]) => placeResults(results, RELEASES).models['openai/gpt-5.5']?.[0].value;

    expect(
      only(
        result('gpt-5.5', { value: 70, measuredAt: '2026-05-01' }),
        result('GPT-5.5', { value: 75, measuredAt: '2026-04-25' })
      )
    ).toBe(70);
    expect(only(result('gpt-5.5', { value: 70, votes: 10 }), result('GPT-5.5', { value: 75, votes: 900 }))).toBe(75);
    expect(only(result('gpt-5.5', { value: 70 }), result('GPT-5.5', { value: 75 }))).toBeUndefined();
  });
});
