import { describe, expect, it } from 'vitest';
import {
  extractEffortTier,
  isFloatingAlias,
  matchExternalBenchmarks,
  parseEpochAiGpqaCsv,
  parseEpochAiMetadataCsv,
  parseEpochAiSweBenchCsv,
  parseLmArenaRows,
  parseOpenRouterEndpointsThroughput,
  parseSweBenchLeaderboardsJson,
  stripRoutingSuffixes,
  type ExternalCandidate,
  type LmArenaApiRow,
} from '../external';
import type { OpenRouterModel } from '../openrouter';
import { ingestOpenRouter } from '../index';
import { toLegacyModel } from '../../catalog/legacy';
import { buildCells, buildCompareRows } from '../../compare/rows';

describe('Tier 1 & Tier 2 pure parsers', () => {
  describe('parseEpochAiGpqaCsv', () => {
    it('parses mean_score into rounded 0-100 percentages with Inspect provenance and effort tier', () => {
      const csv = [
        'Model version,mean_score,Best score (across scorers),Release date,Organization,stderr,Log viewer,id',
        'gpt-6.2-astra_max,0.8644,0.87,2026-12-08,OpenAI,0.01,https://logs.epoch.ai/inspect-viewer/gpt62,rec1',
        '"claude-fable-5-2_high",0.842,0.85,2026-12-01,"Anthropic, Inc.",0.02,https://logs.epoch.ai/inspect-viewer/fable52,rec2',
        'Ergo,0.751,0.751,2026-11-15,Amazon,0.02,,rec3',
      ].join('\n');

      const candidates = parseEpochAiGpqaCsv(csv);

      expect(candidates).toHaveLength(3);
      expect(candidates[0]).toEqual({
        benchmark: 'gpqaDiamond',
        value: 86.4,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/inspect-viewer/gpt62',
        observedAt: '2026-12-08',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-6.2-astra_max',
        organization: 'OpenAI',
        releaseDate: '2026-12-08',
        effortTier: 'max',
      });
      expect(candidates[1]).toMatchObject({
        benchmark: 'gpqaDiamond',
        value: 84.2,
        organization: 'Anthropic, Inc.',
        effortTier: 'high',
      });
      expect(candidates[2]).toMatchObject({
        benchmark: 'gpqaDiamond',
        value: 75.1,
        sourceId: 'epoch-ai:rec3',
      });
      expect(candidates[2].effortTier).toBeUndefined();
    });

    it('skips rows with missing, non-finite, or out-of-range mean_score', () => {
      const csv = [
        'Model version,mean_score,Release date,Organization,Log viewer,id',
        'missing-score,,2026-12-08,OpenAI,https://logs.epoch.ai/1,rec1',
        'nan-score,NaN,2026-12-08,OpenAI,https://logs.epoch.ai/2,rec2',
        'over-one,1.2,2026-12-08,OpenAI,https://logs.epoch.ai/3,rec3',
        'negative,-0.1,2026-12-08,OpenAI,https://logs.epoch.ai/4,rec4',
        ',0.75,2026-12-08,OpenAI,https://logs.epoch.ai/5,rec5',
        'valid-zero,0,2026-12-08,OpenAI,https://logs.epoch.ai/6,rec6',
      ].join('\r\n');

      const candidates = parseEpochAiGpqaCsv(csv);

      expect(candidates).toHaveLength(1);
      expect(candidates[0].rawModelName).toBe('valid-zero');
      expect(candidates[0].value).toBe(0);
    });
  });

  describe('parseEpochAiSweBenchCsv', () => {
    it('parses swe_bench_verified.csv into sweBench candidates with SWE-bench Verified baseLabel', () => {
      const csv = [
        'Model version,mean_score,Release date,Organization,Log viewer,id',
        'gemini-3.5-flash_high,0.793,2026-06-16,Google DeepMind,https://logs.epoch.ai/inspect-viewer/g35,swe1',
        'qwen3.7-max,0.773,2026-06-10,Alibaba,https://logs.epoch.ai/inspect-viewer/q37,swe2',
      ].join('\n');

      const candidates = parseEpochAiSweBenchCsv(csv);

      expect(candidates).toHaveLength(2);
      expect(candidates[0]).toMatchObject({
        benchmark: 'sweBench',
        value: 79.3,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/inspect-viewer/g35',
        observedAt: '2026-06-16',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        effortTier: 'high',
      });
      // "qwen3.7-max" is a model name tier, not an underscore effort suffix
      expect(candidates[1].effortTier).toBeUndefined();
      expect(candidates[1].value).toBe(77.3);
    });
  });

  describe('parseEpochAiMetadataCsv', () => {
    it('builds a metadata lookup keyed by model_version', () => {
      const csv = [
        'model_version,model_group,display_name,organization,date',
        'gpt-6.3-astra_medium,gpt-6.3-astra,"GPT-6.3 Astra (medium)",OpenAI,2026-12-11',
        'claude-haiku-4-5-20251001_32K,claude-haiku-4-5,Claude Haiku 4.5,Anthropic,2025-10-01',
      ].join('\n');

      const meta = parseEpochAiMetadataCsv(csv);

      expect(meta.get('gpt-6.3-astra_medium')).toEqual({
        modelVersion: 'gpt-6.3-astra_medium',
        modelGroup: 'gpt-6.3-astra',
        displayName: 'GPT-6.3 Astra (medium)',
        organization: 'OpenAI',
        date: '2026-12-11',
      });
      expect(meta.get('claude-haiku-4-5-20251001_32K')?.date).toBe('2025-10-01');
    });
  });

  describe('parseLmArenaRows', () => {
    it('filters strictly to category === overall and ignores coding/math/webdev/agent rows', () => {
      const rows: LmArenaApiRow[] = [
        {
          model_name: 'Gemini 4 Carbon (High)',
          organization: 'Google',
          rating: 1526.54,
          rank: 1,
          category: 'overall',
          leaderboard_publish_date: '2026-11-22',
        },
        {
          model_name: 'Gemini 4 Carbon (High)',
          organization: 'Google',
          rating: 1540.1,
          rank: 1,
          category: 'coding',
          leaderboard_publish_date: '2026-11-22',
        },
        {
          model_name: 'WebDev Arena Leader',
          organization: 'Anthropic',
          rating: 1600,
          rank: 1,
          category: 'overall',
          subset: 'webdev',
          leaderboard_publish_date: '2026-12-10',
        },
        {
          model_name: 'Agent Arena Leader',
          organization: 'OpenAI',
          rating: 1590,
          rank: 1,
          category: 'overall',
          arena: 'agent',
          leaderboard_publish_date: '2026-12-10',
        },
        {
          model_name: 'Null Score Model',
          organization: 'Meta',
          rating: null,
          rank: 5,
          category: 'overall',
          leaderboard_publish_date: '2026-11-22',
        },
      ];

      const candidates = parseLmArenaRows(rows);

      expect(candidates).toHaveLength(1);
      expect(candidates[0]).toEqual({
        benchmark: 'chatbotArenaElo',
        value: 1527,
        source: 'lmarena',
        sourceId: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset?config=text_style_control&rank=1',
        observedAt: '2026-11-22',
        method: 'reported',
        baseLabel: 'Chatbot Arena Elo (Style Control)',
        rawModelName: 'Gemini 4 Carbon (High)',
        organization: 'Google',
        effortTier: 'high',
      });
    });
  });

  describe('parseSweBenchLeaderboardsJson', () => {
    it('extracts finite resolved scores from the Verified split only', () => {
      const json = {
        leaderboards: [
          {
            name: 'Lite',
            results: [{ name: 'Lite Only Model', resolved: 88.0, date: '2026-02-01', folder: 'lite-1' }],
          },
          {
            name: 'Verified',
            results: [
              {
                name: 'MiniMax M2.5 (high)',
                resolved: 75.8,
                date: '2026-02-17',
                logs: 'https://logs.swebench.com/minimax-m2-5',
                site: 'https://minimax.io',
                folder: '20260217_mini_minimax-m2.5',
              },
              {
                name: 'Claude 4.6 Opus',
                resolved: 75.6,
                date: '2026-02-17',
                folder: '20260217_mini_claude-4-6-opus',
              },
              {
                name: 'Missing Score',
                resolved: null,
                date: '2026-02-17',
              },
            ],
          },
        ],
      };

      const candidates = parseSweBenchLeaderboardsJson(json);

      expect(candidates).toHaveLength(2);
      expect(candidates[0]).toEqual({
        benchmark: 'sweBench',
        value: 75.8,
        source: 'swe-bench',
        sourceId: 'https://logs.swebench.com/minimax-m2-5',
        observedAt: '2026-02-17',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'MiniMax M2.5 (high)',
        effortTier: 'high',
      });
      expect(candidates[1]).toMatchObject({
        benchmark: 'sweBench',
        value: 75.6,
        sourceId:
          'https://github.com/SWE-bench/experiments/tree/main/evaluation/verified/20260217_mini_claude-4-6-opus',
        rawModelName: 'Claude 4.6 Opus',
      });
      expect(candidates[1].effortTier).toBeUndefined();
    });
  });

  describe('parseOpenRouterEndpointsThroughput', () => {
    it('computes median throughput_last_30m.p50 across active endpoints', () => {
      const payload = {
        data: {
          id: 'openai/gpt-6.2-astra',
          endpoints: [
            { uptime_last_30m: 100, throughput_last_30m: { p50: 42.1 } },
            { uptime_last_30m: 99, throughput_last_30m: { p50: 84.56 } },
            { uptime_last_30m: 98, throughput_last_30m: { p50: 120.0 } },
            { uptime_last_30m: 50, throughput_last_30m: null },
          ],
        },
      };

      const candidate = parseOpenRouterEndpointsThroughput('openai/gpt-6.2-astra', payload, '2026-12-12');

      expect(candidate).toEqual({
        benchmark: 'tokensPerSecond',
        value: 84.6,
        source: 'openrouter',
        sourceId: 'https://openrouter.ai/openai/gpt-6.2-astra',
        observedAt: '2026-12-12',
        method: 'measured',
        baseLabel: 'OpenRouter p50 (30m)',
        rawModelName: 'openai/gpt-6.2-astra',
        directModelId: 'openai/gpt-6.2-astra',
      });
    });

    it('returns null when throughput_last_30m is null or lacks positive finite p50', () => {
      expect(
        parseOpenRouterEndpointsThroughput(
          'openai/gpt-6.2-astra',
          { data: { endpoints: [{ throughput_last_30m: null }, { throughput_last_30m: { p50: 0 } }] } },
          '2026-12-12'
        )
      ).toBeNull();

      expect(parseOpenRouterEndpointsThroughput('openai/gpt-6.2-astra', null, '2026-12-12')).toBeNull();
    });
  });

  describe('extractEffortTier and ID helpers', () => {
    it('extracts _32K and -xhigh effort tags while leaving model-tier names untouched', () => {
      expect(extractEffortTier('claude-haiku-4-5-20251001_32K')).toEqual({
        stem: 'claude-haiku-4-5-20251001',
        effortTier: '32k',
      });
      expect(extractEffortTier('gpt-6.2-astra-xhigh')).toEqual({
        stem: 'gpt-6.2-astra',
        effortTier: 'xhigh',
      });
      expect(extractEffortTier('qwen3.7-max')).toEqual({
        stem: 'qwen3.7-max',
      });
    });

    it('strips routing suffixes and detects floating aliases cleanly', () => {
      expect(stripRoutingSuffixes('openai/gpt-6.2-astra:thinking')).toBe('openai/gpt-6.2-astra');
      expect(stripRoutingSuffixes('unbiased/pareto-latest:free')).toBe('unbiased/pareto-latest');
      expect(isFloatingAlias('~deepseek/deepseek-pro-latest')).toBe(true);
      expect(isFloatingAlias('unbiased/pareto-latest:free')).toBe(true);
      expect(isFloatingAlias('openai/gpt-6.2-astra:free')).toBe(false);
    });
  });
});

function orModel(id: string, overrides: Partial<OpenRouterModel> = {}): OpenRouterModel {
  return {
    id,
    name: id.split('/').pop() ?? id,
    context_length: 128_000,
    pricing: { prompt: '0.000002', completion: '0.000008' },
    ...overrides,
  };
}

function unixDays(isoDate: string): number {
  return Math.floor(new Date(`${isoDate}T00:00:00.000Z`).getTime() / 1000);
}

describe('matchExternalBenchmarks', () => {
  it('excludes floating ~* and *-latest aliases and records them in skippedFloatingAliases', () => {
    const models = [
      orModel('~deepseek/deepseek-pro-latest'),
      orModel('unbiased/pareto-latest'),
      orModel('unbiased/pareto-latest:free'),
      orModel('openai/gpt-6.2-astra'),
    ];
    const candidates: ExternalCandidate[] = [
      {
        benchmark: 'gpqaDiamond',
        value: 86.4,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/1',
        observedAt: '2026-12-08',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-6.2-astra_high',
        organization: 'OpenAI',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 70.0,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/2',
        observedAt: '2026-12-08',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'deepseek-pro-latest',
        organization: 'DeepSeek',
      },
    ];

    const { rows, report } = matchExternalBenchmarks({ models, candidates });

    expect(report.skippedFloatingAliases).toEqual([
      '~deepseek/deepseek-pro-latest',
      'unbiased/pareto-latest',
      'unbiased/pareto-latest:free',
    ]);
    expect(rows.map((r) => r.model_id)).toEqual(['openai/gpt-6.2-astra']);
  });

  it('strips routing suffixes (:free, :batch, :tee, :extended, :thinking) and resolves via canonical_slug and hugging_face_id', () => {
    const models = [
      orModel('meta/muse-ember-1.1:free'),
      orModel('openai/gpt-6.3-astra:batch', {
        canonical_slug: 'openai/gpt-6.3-astra-20261211',
      }),
      orModel('deepseek/deepseek-v4.1-flash-1017:thinking', {
        canonical_slug: 'deepseek/deepseek-v4.1-flash-20261017',
        hugging_face_id: 'deepseek-ai/DeepSeek-V4.1-Flash',
      }),
      orModel('qwen/qwen4-35b-a3b:tee'),
      orModel('anthropic/claude-fable-5.2:extended'),
    ];

    const candidates: ExternalCandidate[] = [
      {
        benchmark: 'gpqaDiamond',
        value: 78.2,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/muse',
        observedAt: '2026-11-10',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'muse-ember-1.1_max',
        organization: 'Meta',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 89.1,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/astra63',
        observedAt: '2026-12-11',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-6.3-astra-20261211_high',
        organization: 'OpenAI',
      },
      {
        benchmark: 'chatbotArenaElo',
        value: 1475,
        source: 'lmarena',
        sourceId: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset',
        observedAt: '2026-11-22',
        method: 'reported',
        baseLabel: 'Chatbot Arena Elo (Style Control)',
        rawModelName: 'deepseek-ai/DeepSeek-V4.1-Flash',
        organization: 'DeepSeek',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 81.0,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/qwen4',
        observedAt: '2026-12-01',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'Qwen4-35B-A3B_xhigh',
        organization: 'Alibaba',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 85.5,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/fable52',
        observedAt: '2026-12-02',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'claude-fable-5-2_max',
        organization: 'Anthropic',
      },
    ];

    const { rows, report } = matchExternalBenchmarks({ models, candidates });

    expect(report.matchedCount).toBe(5);
    expect(report.unmatchedCandidates).toHaveLength(0);
    expect(rows.find((r) => r.model_id === 'meta/muse-ember-1.1:free')?.gpqaDiamond).toBe(78.2);
    expect(rows.find((r) => r.model_id === 'openai/gpt-6.3-astra:batch')?.gpqaDiamond).toBe(89.1);
    expect(rows.find((r) => r.model_id === 'deepseek/deepseek-v4.1-flash-1017:thinking')?.chatbotArenaElo).toBe(1475);
    expect(rows.find((r) => r.model_id === 'qwen/qwen4-35b-a3b:tee')?.provenance?.gpqaDiamond?.label).toBe(
      'GPQA Diamond (xhigh)'
    );
    expect(rows.find((r) => r.model_id === 'anthropic/claude-fable-5.2:extended')?.gpqaDiamond).toBe(85.5);
  });

  it('enforces exact version boundaries and creator namespaces (never fuzzy across versions or creators)', () => {
    const models = [
      orModel('openai/gpt-5'),
      orModel('openai/gpt-5.3'),
      orModel('meta/gpt-5.2-clone'),
      orModel('openai/gpt-5.2'),
    ];
    const candidates: ExternalCandidate[] = [
      {
        benchmark: 'sweBench',
        value: 72.8,
        source: 'swe-bench',
        sourceId: 'https://www.swebench.com/',
        observedAt: '2026-02-19',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'GPT 5.2',
        organization: 'OpenAI',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 80.0,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/54',
        observedAt: '2026-03-01',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-5-4_high',
        organization: 'OpenAI',
      },
    ];

    const { rows, report } = matchExternalBenchmarks({ models, candidates });

    // Only openai/gpt-5.2 receives GPT 5.2; gpt-5, gpt-5.3, and meta/gpt-5.2-clone stay empty.
    expect(rows).toHaveLength(1);
    expect(rows[0].model_id).toBe('openai/gpt-5.2');
    expect(rows[0].sweBench).toBe(72.8);
    expect(report.unmatchedCandidates.map((u) => u.rawModelName)).toEqual(['gpt-5-4_high']);
  });

  it('applies optional ±14 day release date proximity check in structural fallback using metadata dates', () => {
    const models = [
      orModel('openai/gpt-6.2-astra', { created: unixDays('2026-12-08') }),
      orModel('anthropic/claude-fable-5.2', { created: unixDays('2026-12-20') }),
    ];
    const epochMetadata = parseEpochAiMetadataCsv(
      [
        'model_version,model_group,display_name,organization,date',
        'gpt-6.2-astra_high,gpt-6.2-astra,GPT 6.2 Astra,OpenAI,2026-12-01',
        'claude-fable-5-2_high,claude-fable-5-2,Claude Fable 5.2,Anthropic,2026-10-01',
      ].join('\n')
    );

    const candidates: ExternalCandidate[] = [
      {
        benchmark: 'gpqaDiamond',
        value: 86.4,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/1',
        observedAt: '2026-12-01',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-6.2-astra_high',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 84.0,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/2',
        observedAt: '2026-10-01',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'claude-fable-5-2_high',
      },
    ];

    const { rows, report } = matchExternalBenchmarks({
      models,
      candidates,
      epochMetadata,
      aliases: [],
    });

    // 7 days diff passes; 80 days diff fails structural proximity check.
    expect(rows.map((r) => r.model_id)).toEqual(['openai/gpt-6.2-astra']);
    expect(report.unmatchedCandidates).toHaveLength(1);
    expect(report.unmatchedCandidates[0].rawModelName).toBe('claude-fable-5-2_high');
  });

  it('suppresses ambiguous multi-tier candidates as unknown and logs diagnostics, while curated effort rules resolve deterministically', () => {
    const models = [orModel('openai/gpt-6.2-astra'), orModel('amazon/ergo-1.0')];
    const candidates: ExternalCandidate[] = [
      // Ambiguous: both medium and high exist without an explicit rule
      {
        benchmark: 'gpqaDiamond',
        value: 82.1,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/m',
        observedAt: '2026-12-08',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-6.2-astra_medium',
        organization: 'OpenAI',
        effortTier: 'medium',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 86.4,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/h',
        observedAt: '2026-12-08',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-6.2-astra_high',
        organization: 'OpenAI',
        effortTier: 'high',
      },
      // Curated alias + effort rule picks high for amazon/ergo-1.0 even when Ergo has no version token
      {
        benchmark: 'gpqaDiamond',
        value: 74.0,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/ergo-m',
        observedAt: '2026-11-15',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'Ergo_medium',
        organization: 'Amazon',
        effortTier: 'medium',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 77.5,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/ergo-h',
        observedAt: '2026-11-15',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'Ergo_high',
        organization: 'Amazon',
        effortTier: 'high',
      },
    ];

    const { rows, report } = matchExternalBenchmarks({
      models,
      candidates,
      aliases: [
        {
          openRouterId: 'amazon/ergo-1.0',
          externalIds: ['ergo'],
          defaultEffortTier: 'high',
        },
      ],
    });

    // gpt-6.2-astra has only ambiguous gpqaDiamond, so no row is emitted and ambiguity is logged.
    expect(rows.find((r) => r.model_id === 'openai/gpt-6.2-astra')).toBeUndefined();
    expect(report.ambiguousEffortTiers).toHaveLength(1);
    expect(report.ambiguousEffortTiers[0]).toMatchObject({
      modelId: 'openai/gpt-6.2-astra',
      benchmark: 'gpqaDiamond',
    });

    const ergoRow = rows.find((r) => r.model_id === 'amazon/ergo-1.0');
    expect(ergoRow?.gpqaDiamond).toBe(77.5);
    expect(ergoRow?.provenance?.gpqaDiamond?.label).toBe('GPQA Diamond (high)');
  });

  it('resolves SWE-bench Verified conflicts by newer observedAt date, breaking exact ties in favor of epoch-ai', () => {
    const models = [
      orModel('google/gemini-3.5-flash'),
      orModel('anthropic/claude-opus-4.6'),
      orModel('deepseek/deepseek-v4-pro'),
    ];

    const candidates: ExternalCandidate[] = [
      // Case 1: epoch-ai newer than swe-bench -> epoch-ai wins
      {
        benchmark: 'sweBench',
        value: 79.3,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/g35',
        observedAt: '2026-06-16',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'gemini-3.5-flash_high',
        organization: 'Google',
        effortTier: 'high',
      },
      {
        benchmark: 'sweBench',
        value: 71.8,
        source: 'swe-bench',
        sourceId: 'https://www.swebench.com/g35',
        observedAt: '2026-02-26',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'Gemini 3.5 Flash (high)',
        effortTier: 'high',
      },
      // Case 2: swe-bench newer than epoch-ai -> swe-bench wins
      {
        benchmark: 'sweBench',
        value: 74.0,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/opus46',
        observedAt: '2026-01-10',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'claude-opus-4-6',
        organization: 'Anthropic',
      },
      {
        benchmark: 'sweBench',
        value: 75.6,
        source: 'swe-bench',
        sourceId: 'https://www.swebench.com/opus46',
        observedAt: '2026-02-17',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'Claude 4.6 Opus',
      },
      // Case 3: exact date tie -> epoch-ai wins
      {
        benchmark: 'sweBench',
        value: 77.6,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/dsv4',
        observedAt: '2026-06-16',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'deepseek-v4-pro_max',
        organization: 'DeepSeek',
        effortTier: 'max',
      },
      {
        benchmark: 'sweBench',
        value: 79.0,
        source: 'swe-bench',
        sourceId: 'https://www.swebench.com/dsv4',
        observedAt: '2026-06-16',
        method: 'reported',
        baseLabel: 'SWE-bench Verified',
        rawModelName: 'DeepSeek V4 Pro (max)',
        effortTier: 'max',
      },
    ];

    const { rows } = matchExternalBenchmarks({ models, candidates });

    const g35 = rows.find((r) => r.model_id === 'google/gemini-3.5-flash');
    expect(g35?.sweBench).toBe(79.3);
    expect(g35?.provenance?.sweBench?.source).toBe('epoch-ai');
    expect(g35?.provenance?.sweBench?.label).toBe('SWE-bench Verified (high)');

    const opus = rows.find((r) => r.model_id === 'anthropic/claude-opus-4.6');
    expect(opus?.sweBench).toBe(75.6);
    expect(opus?.provenance?.sweBench?.source).toBe('swe-bench');
    expect(opus?.provenance?.sweBench?.label).toBe('SWE-bench Verified');

    const dsv4 = rows.find((r) => r.model_id === 'deepseek/deepseek-v4-pro');
    expect(dsv4?.sweBench).toBe(77.6);
    expect(dsv4?.provenance?.sweBench?.source).toBe('epoch-ai');
    expect(dsv4?.provenance?.sweBench?.label).toBe('SWE-bench Verified (max)');
  });

  it('propagates matched provenance end-to-end through ingestOpenRouter, toLegacyModel, and Showdown rows', () => {
    const models = [orModel('google/gemini-3.5-flash', { created: unixDays('2026-06-16') })];

    const gpqaCsv = [
      'Model version,mean_score,Release date,Organization,Log viewer,id',
      'gemini-3.5-flash_high,0.832,2026-06-16,Google DeepMind,https://logs.epoch.ai/gpqa-g35,g1',
    ].join('\n');
    const sweCsv = [
      'Model version,mean_score,Release date,Organization,Log viewer,id',
      'gemini-3.5-flash_high,0.793,2026-06-16,Google DeepMind,https://logs.epoch.ai/swe-g35,s1',
    ].join('\n');
    const arenaRows: LmArenaApiRow[] = [
      {
        model_name: 'Gemini 3.5 Flash',
        organization: 'Google',
        rating: 1465.4,
        rank: 4,
        category: 'overall',
        leaderboard_publish_date: '2026-07-01',
      },
    ];
    const throughput = parseOpenRouterEndpointsThroughput(
      'google/gemini-3.5-flash',
      { data: { endpoints: [{ throughput_last_30m: { p50: 142.3 } }] } },
      '2026-12-12'
    );

    const candidates = [
      ...parseEpochAiGpqaCsv(gpqaCsv),
      ...parseEpochAiSweBenchCsv(sweCsv),
      ...parseLmArenaRows(arenaRows),
      ...(throughput ? [throughput] : []),
    ];

    const { rows } = matchExternalBenchmarks({ models, candidates });
    const ingested = ingestOpenRouter({
      models,
      benchmarkRows: rows,
      existingIds: new Set(),
      now: new Date('2026-12-12T00:00:00.000Z'),
    });

    const legacy = toLegacyModel(ingested.newEntries[0], new Date('2026-12-12T00:00:00.000Z'));
    expect(legacy.benchmarks.gpqaDiamond).toEqual({
      value: 83.2,
      label: 'GPQA Diamond (high)',
      source: 'Epoch AI',
      sourceId: 'https://logs.epoch.ai/gpqa-g35',
      observedAt: '2026-06-16',
      method: 'reported',
    });
    expect(legacy.benchmarks.chatbotArenaElo?.source).toBe('LMArena');
    expect(legacy.benchmarks.tokensPerSecond?.method).toBe('measured');

    const verifiedRow = buildCompareRows().find((r) => r.key === 'sweBenchVerified')!;
    const proRow = buildCompareRows().find((r) => r.key === 'sweBenchPro')!;
    expect(buildCells(verifiedRow, [legacy])[0].text).toBe('79.3');
    expect(buildCells(proRow, [legacy])[0].text).toBe('—');
  });

  it('matches default CURATED_BENCHMARK_ALIASES to canonical OpenRouter releases without cross-matching unrelated creators', () => {
    const models = [orModel('amazon/ergo-1.0'), orModel('anthropic/claude-haiku-4.5'), orModel('openai/gpt-5-nano')];
    const candidates: ExternalCandidate[] = [
      {
        benchmark: 'gpqaDiamond',
        value: 75.1,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/ergo-amazon',
        observedAt: '2026-11-15',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'Ergo',
        organization: 'Amazon',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 99.9,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/ergo-meta',
        observedAt: '2026-12-01',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'Ergo',
        organization: 'Meta',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 71.0,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/haiku45',
        observedAt: '2025-10-01',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'claude-haiku-4-5-20251001_32K',
        organization: 'Anthropic, Inc.',
      },
      {
        benchmark: 'gpqaDiamond',
        value: 66.2,
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/gpt5nano',
        observedAt: '2025-08-07',
        method: 'reported',
        baseLabel: 'GPQA Diamond',
        rawModelName: 'gpt-5-nano-2025-08-07',
        organization: 'OpenAI',
      },
    ];

    const { rows, report } = matchExternalBenchmarks({ models, candidates });

    expect(rows.find((r) => r.model_id === 'amazon/ergo-1.0')?.gpqaDiamond).toBe(75.1);
    expect(rows.find((r) => r.model_id === 'anthropic/claude-haiku-4.5')?.gpqaDiamond).toBe(71.0);
    expect(rows.find((r) => r.model_id === 'openai/gpt-5-nano')?.gpqaDiamond).toBe(66.2);
    expect(report.unmatchedCandidates).toHaveLength(1);
    expect(report.unmatchedCandidates[0]).toMatchObject({
      rawModelName: 'Ergo',
      organization: 'Meta',
    });
  });

  it('uses model_metadata.csv release date in provenance.observedAt when Epoch AI CSV Release date is empty', () => {
    const models = [orModel('anthropic/claude-haiku-4.5')];
    const gpqaCsv = [
      'Model version,mean_score,Release date,Organization,Log viewer,id',
      'claude-haiku-4-5-20251001_32K,0.71,,Anthropic,https://logs.epoch.ai/haiku45,rec1',
    ].join('\n');
    const epochMetadata = parseEpochAiMetadataCsv(
      [
        'model_version,model_group,display_name,organization,date',
        'claude-haiku-4-5-20251001_32K,claude-haiku-4-5,Claude Haiku 4.5,Anthropic,2025-10-01',
      ].join('\n')
    );

    const candidates = parseEpochAiGpqaCsv(gpqaCsv);
    expect(candidates[0].releaseDate).toBeUndefined();
    expect(candidates[0].observedAt).toBe('');

    const { rows } = matchExternalBenchmarks({
      models,
      candidates,
      epochMetadata,
      observedAt: '2026-12-12T00:00:00.000Z',
    });

    expect(rows).toHaveLength(1);
    expect(rows[0].provenance?.gpqaDiamond).toEqual({
      source: 'epoch-ai',
      sourceId: 'https://logs.epoch.ai/haiku45',
      observedAt: '2025-10-01',
      method: 'reported',
      label: 'GPQA Diamond (32k)',
    });
  });
});
