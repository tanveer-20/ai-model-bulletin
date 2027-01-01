import { describe, expect, it } from 'vitest';
import { displayName, restoreSyncedIdentity, sourceLabel, syncState, toMeasurement } from '../legacy';
import type { Observation } from '../../types';
import type { ModelEntry } from '../../../types/model';
import { makeModel, makeSyncedModel } from '../../../test/factories';

describe('source labels and measurement conversion', () => {
  it('renders human-readable publisher names for Epoch AI, LMArena, and SWE-bench', () => {
    const epochObs: Observation = {
      value: 84.5,
      source: 'epoch-ai',
      sourceId: 'https://logs.epoch.ai/inspect-viewer/1',
      observedAt: '2026-12-08',
      method: 'reported',
      label: 'GPQA Diamond (high)',
    };
    const arenaObs: Observation = {
      value: 1507,
      source: 'lmarena',
      sourceId: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset',
      observedAt: '2026-11-22',
      method: 'reported',
      label: 'Chatbot Arena Elo (Style Control)',
    };
    const sweObs: Observation = {
      value: 75.8,
      source: 'swe-bench',
      sourceId: 'https://www.swebench.com/',
      observedAt: '2026-02-17',
      method: 'reported',
      label: 'SWE-bench Verified (high)',
    };

    expect(toMeasurement(epochObs)?.source).toBe('Epoch AI');
    expect(toMeasurement(arenaObs)?.source).toBe('LMArena');
    expect(toMeasurement(sweObs)?.source).toBe('SWE-bench');

    expect(sourceLabel('epoch-ai')).toBe('Epoch AI');
    expect(sourceLabel('lmarena')).toBe('LMArena');
    expect(sourceLabel('swe-bench')).toBe('SWE-bench');
  });
});

describe('displayName routing tag cleanup', () => {
  const entry = (name: string, creator: string): ModelEntry => ({ name, creator }) as unknown as ModelEntry;

  it('strips trailing routing tags (batch, TEE, free, thinking, extended) case-insensitively', () => {
    expect(displayName(entry('OpenAI: GPT-6.3 Astra (batch)', 'OpenAI'))).toBe('GPT-6.3 Astra');
    expect(displayName(entry('Amazon Ergo (TEE)', 'Open Community'))).toBe('Amazon Ergo');
    expect(displayName(entry('Qwen: Qwen4 35B A3B (TEE)', 'Alibaba Cloud'))).toBe('Qwen4 35B A3B');
    expect(displayName(entry('Nemotron 3.5 (FREE)', 'NVIDIA'))).toBe('Nemotron 3.5');
    expect(displayName(entry('DeepSeek R2 (Thinking)', 'DeepSeek'))).toBe('DeepSeek R2');
    expect(displayName(entry('Claude 4.6 Opus (extended)', 'Anthropic'))).toBe('Claude 4.6 Opus');
  });

  it('preserves non-routing parentheticals', () => {
    expect(displayName(entry('Claude 4.6 (Preview)', 'Anthropic'))).toBe('Claude 4.6 (Preview)');
  });
});

describe('restoreSyncedIdentity', () => {
  it('rebuilds identity and origin from a database row that lost both', () => {
    const stored = makeSyncedModel('synced-openai-gpt-x', {
      links: { openRouter: 'https://openrouter.ai/openai/gpt-x' },
    });
    delete stored.stableId;
    delete stored.origin;

    const restored = restoreSyncedIdentity(stored);

    expect(restored.stableId).toBe('openrouter:openai/gpt-x');
    expect(restored.origin).toBe('cached');
    expect(syncState(restored)).toBe('cached');
  });

  it('keeps a :free suffix so variant dedup can still see it', () => {
    const stored = makeSyncedModel('synced-openai-gpt-x-free', {
      links: { openRouter: 'https://openrouter.ai/openai/gpt-x:free' },
    });
    delete stored.stableId;
    delete stored.origin;

    expect(restoreSyncedIdentity(stored).stableId).toBe('openrouter:openai/gpt-x:free');
  });

  it('treats a synced- id as cached even before the link is read', () => {
    const stored = makeSyncedModel('synced-openai-gpt-x');
    delete stored.stableId;
    delete stored.origin;

    expect(syncState(stored)).toBe('cached');
  });

  it('does not rewrite a curated release', () => {
    const curated = makeModel('gpt-5-6-sol');
    expect(restoreSyncedIdentity(curated)).toBe(curated);
    expect(syncState(curated)).toBe('none');
  });
});
