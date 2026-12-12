import { describe, expect, it } from 'vitest';
import { sourceLabel, toMeasurement } from '../legacy';
import type { Observation } from '../../types';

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
