import { describe, expect, it } from 'vitest';
import { observationsFromRow, type ExternalBenchmarkRow } from '../benchmarks';
import { toMeasurement } from '../../catalog/legacy';

const FALLBACK_OBSERVED_AT = '2026-12-12T00:00:00.000Z';

describe('observationsFromRow', () => {
  it('preserves per-metric provenance when row.provenance is present', () => {
    const row: ExternalBenchmarkRow = {
      model_id: 'openai/gpt-6.2-astra',
      gpqaDiamond: 86.4,
      sweBench: 78.7,
      chatbotArenaElo: 1512,
      tokensPerSecond: 94.2,
      provenance: {
        gpqaDiamond: {
          source: 'epoch-ai',
          sourceId: 'https://logs.epoch.ai/inspect-viewer/gpqa-123',
          observedAt: '2026-12-08',
          method: 'reported',
          label: 'GPQA Diamond (high)',
        },
        sweBench: {
          source: 'swe-bench',
          sourceId: 'https://www.swebench.com/logs/gpt-6-2',
          observedAt: '2026-12-09',
          method: 'reported',
          label: 'SWE-bench Verified (high)',
        },
        chatbotArenaElo: {
          source: 'lmarena',
          sourceId: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset?config=text_style_control&rank=2',
          observedAt: '2026-11-22',
          method: 'reported',
          label: 'Chatbot Arena Elo (Style Control)',
        },
        tokensPerSecond: {
          source: 'openrouter',
          sourceId: 'https://openrouter.ai/openai/gpt-6.2-astra',
          observedAt: '2026-12-12',
          method: 'measured',
          label: 'OpenRouter p50 (30m)',
        },
      },
      updated_at: '2026-12-12T00:00:00.000Z',
    };

    const observations = observationsFromRow(row, FALLBACK_OBSERVED_AT);

    expect(observations.gpqaDiamond).toEqual({
      value: 86.4,
      source: 'epoch-ai',
      sourceId: 'https://logs.epoch.ai/inspect-viewer/gpqa-123',
      observedAt: '2026-12-08',
      method: 'reported',
      label: 'GPQA Diamond (high)',
    });
    expect(observations.sweBench).toEqual({
      value: 78.7,
      source: 'swe-bench',
      sourceId: 'https://www.swebench.com/logs/gpt-6-2',
      observedAt: '2026-12-09',
      method: 'reported',
      label: 'SWE-bench Verified (high)',
    });
    expect(observations.chatbotArenaElo).toEqual({
      value: 1512,
      source: 'lmarena',
      sourceId: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset?config=text_style_control&rank=2',
      observedAt: '2026-11-22',
      method: 'reported',
      label: 'Chatbot Arena Elo (Style Control)',
    });
    expect(observations.tokensPerSecond).toEqual({
      value: 94.2,
      source: 'openrouter',
      sourceId: 'https://openrouter.ai/openai/gpt-6.2-astra',
      observedAt: '2026-12-12',
      method: 'measured',
      label: 'OpenRouter p50 (30m)',
    });
  });

  it('remains backward compatible when provenance is omitted', () => {
    const row: ExternalBenchmarkRow = {
      model_id: 'meta/muse-wonder',
      sweBench: 83.4,
      math500: null,
      gpqaDiamond: undefined,
    };

    const observations = observationsFromRow(row, FALLBACK_OBSERVED_AT);

    expect(observations.sweBench).toEqual({
      value: 83.4,
      source: 'external-benchmarks',
      sourceId: 'meta/muse-wonder',
      observedAt: FALLBACK_OBSERVED_AT,
      method: 'reported',
      label: 'SWE-bench Verified',
    });
    expect(observations.math500).toBeUndefined();
    expect(observations.gpqaDiamond).toBeUndefined();
  });

  it('falls back per field when partial provenance omits label or observedAt', () => {
    const row: ExternalBenchmarkRow = {
      model_id: 'google/gemini-4-carbon',
      gpqaDiamond: 88.1,
      provenance: {
        gpqaDiamond: {
          source: 'epoch-ai',
          sourceId: 'epoch-ai:42',
          observedAt: '',
          method: 'reported',
        },
      },
    };

    const observations = observationsFromRow(row, FALLBACK_OBSERVED_AT);

    expect(observations.gpqaDiamond).toEqual({
      value: 88.1,
      source: 'epoch-ai',
      sourceId: 'epoch-ai:42',
      observedAt: FALLBACK_OBSERVED_AT,
      method: 'reported',
      label: 'GPQA Diamond',
    });
  });

  it('ignores non-finite values rather than emitting invalid observations', () => {
    const row: ExternalBenchmarkRow = {
      model_id: 'test/nan',
      gpqaDiamond: Number.NaN,
      sweBench: Number.POSITIVE_INFINITY,
    };

    const observations = observationsFromRow(row, FALLBACK_OBSERVED_AT);

    expect(observations).toEqual({});
  });

  it('round-trips per-metric provenance into human-readable Measurement', () => {
    const row: ExternalBenchmarkRow = {
      model_id: 'anthropic/claude-fable-5.2',
      gpqaDiamond: 85.2,
      provenance: {
        gpqaDiamond: {
          source: 'epoch-ai',
          sourceId: 'https://logs.epoch.ai/inspect-viewer/fable',
          observedAt: '2026-12-08',
          method: 'reported',
          label: 'GPQA Diamond (max)',
        },
      },
    };

    const observations = observationsFromRow(row, FALLBACK_OBSERVED_AT);
    const measurement = toMeasurement(observations.gpqaDiamond);

    expect(measurement).toEqual({
      value: 85.2,
      label: 'GPQA Diamond (max)',
      source: 'Epoch AI',
      sourceId: 'https://logs.epoch.ai/inspect-viewer/fable',
      observedAt: '2026-12-08',
      method: 'reported',
    });
  });
});
