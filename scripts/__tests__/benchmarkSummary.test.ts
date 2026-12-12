import { describe, expect, it } from 'vitest';
import { formatBenchmarkLoadSummary, summarizeExternalBenchmarks } from '../benchmarkSummary';
import type { ExternalBenchmarkRow } from '../../src/domain/ingest/benchmarks';

describe('benchmarkSummary', () => {
  it('summarizes total rows and per-metric provenance counts', () => {
    const rows: ExternalBenchmarkRow[] = [
      {
        model_id: 'openai/gpt-6.2-astra',
        gpqaDiamond: 88,
        chatbotArenaElo: 1525,
        provenance: {
          gpqaDiamond: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/gpt62',
            observedAt: '2026-12-08',
            method: 'reported',
          },
          chatbotArenaElo: {
            source: 'lmarena',
            sourceId: 'https://lmarena.ai',
            observedAt: '2026-12-09',
            method: 'measured',
          },
        },
      },
      {
        model_id: 'anthropic/claude-fable-5.2',
        gpqaDiamond: 85,
        provenance: {
          gpqaDiamond: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/fable',
            observedAt: '2026-12-08',
            method: 'reported',
          },
        },
      },
      {
        model_id: 'legacy/no-provenance',
        sweBench: 50,
        provenance: {},
      },
    ];

    const summary = summarizeExternalBenchmarks(rows);
    expect(summary).toEqual({
      totalRows: 3,
      withProvenance: 2,
      perMetricProvenance: {
        gpqaDiamond: 2,
        chatbotArenaElo: 1,
      },
    });

    const formatted = formatBenchmarkLoadSummary(rows);
    expect(formatted).toContain('3 external benchmark rows');
    expect(formatted).toContain('2 with per-metric provenance');
    expect(formatted).toContain('gpqaDiamond=2');
    expect(formatted).toContain('chatbotArenaElo=1');
  });

  it('handles empty rows cleanly', () => {
    expect(summarizeExternalBenchmarks([])).toEqual({
      totalRows: 0,
      withProvenance: 0,
      perMetricProvenance: {},
    });
    expect(formatBenchmarkLoadSummary([])).toBe(
      '0 external benchmark rows (0 with per-metric provenance; metrics: none)'
    );
  });
});
