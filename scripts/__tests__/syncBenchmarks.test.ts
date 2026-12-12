import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { deflateRawSync } from 'node:zlib';
import { describe, expect, it, vi } from 'vitest';
import {
  extractZipEntries,
  fetchLmArenaRows,
  mergeWithExistingBenchmarkRows,
  parseCliArgs,
  syncBenchmarks,
  upsertExternalBenchmarks,
  type SupabaseUpsertClient,
} from '../syncBenchmarks';
import type { ExternalBenchmarkRow } from '../../src/domain/ingest/benchmarks';

/**
 * Build a minimal valid PKZIP archive buffer for testing `extractZipEntries`
 * without pulling any ZIP library dependency.
 */
function buildTestZip(
  entries: Array<{ name: string; content: string; method?: 0 | 8; useDataDescriptor?: boolean }>
): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const rawBuf = Buffer.from(entry.content, 'utf8');
    const method = entry.method ?? 8;
    const payload = method === 8 ? deflateRawSync(rawBuf) : rawBuf;
    const flags = entry.useDataDescriptor ? 0x0008 : 0x0000;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(flags, 6);
    localHeader.writeUInt16LE(method, 8);
    localHeader.writeUInt32LE(0, 14); // crc32 ignored by extractor
    localHeader.writeUInt32LE(entry.useDataDescriptor ? 0 : payload.length, 18);
    localHeader.writeUInt32LE(entry.useDataDescriptor ? 0 : rawBuf.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, payload);
    let dataDescriptor = Buffer.alloc(0);
    if (entry.useDataDescriptor) {
      dataDescriptor = Buffer.alloc(16);
      dataDescriptor.writeUInt32LE(0x08074b50, 0);
      dataDescriptor.writeUInt32LE(0, 4);
      dataDescriptor.writeUInt32LE(payload.length, 8);
      dataDescriptor.writeUInt32LE(rawBuf.length, 12);
      localParts.push(dataDescriptor);
    }

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(flags, 8);
    centralHeader.writeUInt16LE(method, 10);
    centralHeader.writeUInt32LE(0, 16);
    centralHeader.writeUInt32LE(payload.length, 20);
    centralHeader.writeUInt32LE(rawBuf.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + payload.length + dataDescriptor.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

describe('extractZipEntries', () => {
  it('extracts stored and deflated entries including data-descriptor streams', () => {
    const zip = buildTestZip([
      { name: 'gpqa_diamond.csv', content: 'Model version,mean_score\ngpt-6,0.85\n', method: 8 },
      { name: 'README.md', content: 'Epoch AI CC-BY 4.0', method: 0 },
      {
        name: 'nested/swe_bench_verified.csv',
        content: 'Model version,mean_score\nclaude-5,0.80\n',
        method: 8,
        useDataDescriptor: true,
      },
    ]);

    const entries = extractZipEntries(zip);

    expect(entries.get('gpqa_diamond.csv')?.toString('utf8')).toBe('Model version,mean_score\ngpt-6,0.85\n');
    expect(entries.get('README.md')?.toString('utf8')).toBe('Epoch AI CC-BY 4.0');
    expect(entries.get('nested/swe_bench_verified.csv')?.toString('utf8')).toBe(
      'Model version,mean_score\nclaude-5,0.80\n'
    );
  });

  it('throws a clear error when given a non-ZIP buffer', () => {
    expect(() => extractZipEntries(Buffer.from('not a zip archive', 'utf8'))).toThrow(/invalid zip/i);
  });
});

describe('parseCliArgs', () => {
  it('parses --dry-run and --fixture-dir in both space and equals forms', () => {
    expect(parseCliArgs([])).toEqual({ dryRun: false });
    expect(parseCliArgs(['--dry-run'])).toEqual({ dryRun: true });
    expect(parseCliArgs(['--dry-run', '--fixture-dir', './fixtures'])).toEqual({
      dryRun: true,
      fixtureDir: './fixtures',
    });
    expect(parseCliArgs(['--fixture-dir=/tmp/bench'])).toEqual({
      dryRun: false,
      fixtureDir: '/tmp/bench',
    });
  });

  it('throws when --fixture-dir is passed without a value', () => {
    expect(() => parseCliArgs(['--fixture-dir'])).toThrow(/--fixture-dir/i);
  });
});

describe('fetchLmArenaRows', () => {
  it('paginates Hugging Face Datasets Server rows until num_rows_total is reached', async () => {
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            rows: [
              { row_idx: 0, row: { model_name: 'Model A', rating: 1500, category: 'overall' } },
              { row_idx: 1, row: { model_name: 'Model B', rating: 1480, category: 'overall' } },
            ],
            num_rows_total: 3,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      )
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            rows: [{ row_idx: 2, row: { model_name: 'Model C', rating: 1460, category: 'overall' } }],
            num_rows_total: 3,
          }),
          { status: 200, headers: { 'content-type': 'application/json' } }
        )
      );

    const rows = await fetchLmArenaRows({ fetchFn: fetchMock, pageSize: 2 });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(String(fetchMock.mock.calls[0][0])).toContain('offset=0&length=2');
    expect(String(fetchMock.mock.calls[1][0])).toContain('offset=2&length=2');
    expect(rows.map((r) => r.model_name)).toEqual(['Model A', 'Model B', 'Model C']);
  });

  it('retries on HTTP 429 using Retry-After before failing', async () => {
    const sleepMock = vi.fn().mockResolvedValue(undefined);
    const fetchMock = vi
      .fn<typeof fetch>()
      .mockResolvedValueOnce(new Response('rate limited', { status: 429, headers: { 'Retry-After': '1' } }))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            rows: [{ row_idx: 0, row: { model_name: 'Model A', rating: 1500, category: 'overall' } }],
            num_rows_total: 1,
          }),
          { status: 200 }
        )
      );

    const rows = await fetchLmArenaRows({
      fetchFn: fetchMock,
      pageSize: 10,
      sleepFn: sleepMock,
    });

    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(sleepMock).toHaveBeenCalledWith(1000);
    expect(rows).toHaveLength(1);
    expect(rows[0].model_name).toBe('Model A');
  });
});

describe('syncBenchmarks', () => {
  it('runs deterministically from --fixture-dir in dry-run without Supabase env or OPENROUTER_API_KEY', async () => {
    const fixtureDir = mkdtempSync(path.join(tmpdir(), 'fr-bench-fixtures-'));
    try {
      writeFileSync(
        path.join(fixtureDir, 'openrouter.json'),
        JSON.stringify({
          data: [
            {
              id: 'openai/gpt-6.2-astra',
              canonical_slug: 'openai/gpt-6.2-astra-20261208',
              name: 'GPT-6.2 Astra',
              created: Math.floor(Date.parse('2026-12-08T00:00:00Z') / 1000),
            },
            {
              id: 'anthropic/claude-fable-5.2',
              name: 'Claude Fable 5.2',
              created: Math.floor(Date.parse('2026-12-01T00:00:00Z') / 1000),
            },
            {
              id: '~openai/gpt-latest',
              name: 'GPT Latest',
              created: Math.floor(Date.parse('2026-12-10T00:00:00Z') / 1000),
            },
          ],
        }),
        'utf8'
      );

      writeFileSync(
        path.join(fixtureDir, 'gpqa_diamond.csv'),
        [
          'Model version,mean_score,Release date,Organization,Log viewer,id',
          'gpt-6.2-astra_max,0.864,2026-12-08,OpenAI,https://logs.epoch.ai/inspect-viewer/gpt62,rec1',
          'claude-fable-5-2_medium,0.81,2026-12-01,Anthropic,https://logs.epoch.ai/inspect-viewer/fable-med,rec2',
          'claude-fable-5-2_high,0.842,2026-12-01,Anthropic,https://logs.epoch.ai/inspect-viewer/fable-high,rec3',
          'unknown-mystery-9,0.72,2026-12-01,UnknownLab,,rec4',
        ].join('\n'),
        'utf8'
      );

      writeFileSync(
        path.join(fixtureDir, 'swe_bench_verified.csv'),
        [
          'Model version,mean_score,Release date,Organization,Log viewer,id',
          'gpt-6.2-astra_max,0.805,2026-12-08,OpenAI,https://logs.epoch.ai/inspect-viewer/gpt62-swe,swe1',
        ].join('\n'),
        'utf8'
      );

      writeFileSync(
        path.join(fixtureDir, 'model_metadata.csv'),
        [
          'model_version,model_group,display_name,organization,date',
          'gpt-6.2-astra_max,gpt-6.2-astra,GPT-6.2 Astra,OpenAI,2026-12-08',
        ].join('\n'),
        'utf8'
      );

      writeFileSync(
        path.join(fixtureDir, 'lmarena.json'),
        JSON.stringify({
          rows: [
            {
              row: {
                model_name: 'GPT-6.2 Astra',
                organization: 'OpenAI',
                rating: 1524.6,
                rank: 1,
                category: 'overall',
                leaderboard_publish_date: '2026-12-09',
              },
            },
          ],
        }),
        'utf8'
      );

      writeFileSync(
        path.join(fixtureDir, 'leaderboards.json'),
        JSON.stringify({
          leaderboards: [
            {
              name: 'Verified',
              results: [
                {
                  name: 'GPT-6.2 Astra',
                  resolved: 78.2,
                  date: '2026-12-07',
                  logs: 'https://www.swebench.com/logs/gpt62',
                },
              ],
            },
          ],
        }),
        'utf8'
      );

      const logs: string[] = [];
      const result = await syncBenchmarks({
        dryRun: true,
        fixtureDir,
        now: new Date('2026-12-12T00:00:00Z'),
        env: {},
        logger: {
          info: (msg) => logs.push(msg),
          warn: (msg) => logs.push(msg),
        },
      });

      expect(result.upsertedCount).toBe(0);
      expect(result.rows).toHaveLength(1);
      expect(result.rows[0]).toMatchObject({
        model_id: 'openai/gpt-6.2-astra',
        gpqaDiamond: 86.4,
        sweBench: 80.5, // Epoch AI (2026-12-08) beats SWE-bench GitHub (2026-12-07)
        chatbotArenaElo: 1525,
        updated_at: '2026-12-12T00:00:00.000Z',
      });
      expect(result.rows[0].provenance?.gpqaDiamond).toEqual({
        source: 'epoch-ai',
        sourceId: 'https://logs.epoch.ai/inspect-viewer/gpt62',
        observedAt: '2026-12-08',
        method: 'reported',
        label: 'GPQA Diamond (max)',
      });
      expect(result.report.skippedFloatingAliases).toContain('~openai/gpt-latest');
      expect(result.report.ambiguousEffortTiers).toHaveLength(1);
      expect(result.report.ambiguousEffortTiers[0].modelId).toBe('anthropic/claude-fable-5.2');
      expect(result.report.unmatchedCandidates.some((c) => c.rawModelName === 'unknown-mystery-9')).toBe(true);
      expect(logs.some((line) => /OPENROUTER_API_KEY/i.test(line))).toBe(true);
      expect(logs.some((line) => /ambiguous/i.test(line))).toBe(true);
      expect(logs.some((line) => /unmatched/i.test(line))).toBe(true);
    } finally {
      rmSync(fixtureDir, { recursive: true, force: true });
    }
  });

  it('fetches authenticated OpenRouter /endpoints throughput when OPENROUTER_API_KEY is set and isolates source failures', async () => {
    const epochZip = buildTestZip([
      {
        name: 'gpqa_diamond.csv',
        content:
          'Model version,mean_score,Release date,Organization,Log viewer,id\n' +
          'gpt-6.2-astra_max,0.88,2026-12-08,OpenAI,https://logs.epoch.ai/gpt62,rec1\n',
      },
      {
        name: 'swe_bench_verified.csv',
        content: 'Model version,mean_score,Release date,Organization,Log viewer,id\n',
      },
    ]);

    const fetchMock = vi.fn<typeof fetch>(async (input, init) => {
      const url = String(input);
      if (url === 'https://openrouter.ai/api/v1/models') {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 'openai/gpt-6.2-astra',
                name: 'GPT-6.2 Astra',
                created: Math.floor(Date.parse('2026-12-08T00:00:00Z') / 1000),
              },
              {
                id: '~openai/gpt-latest',
                name: 'GPT Latest',
                created: Math.floor(Date.parse('2026-12-10T00:00:00Z') / 1000),
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url === 'https://epoch.ai/data/benchmark_data.zip') {
        return new Response(new Uint8Array(epochZip), { status: 200 });
      }
      if (url.startsWith('https://datasets-server.huggingface.co/rows')) {
        return new Response('Upstream error', { status: 503 });
      }
      if (url.includes('leaderboards.json')) {
        return new Response(JSON.stringify({ leaderboards: [{ name: 'Verified', results: [] }] }), {
          status: 200,
        });
      }
      if (url === 'https://openrouter.ai/api/v1/models/openai/gpt-6.2-astra/endpoints') {
        expect((init?.headers as Record<string, string> | undefined)?.Authorization).toBe('Bearer or-test-key');
        return new Response(
          JSON.stringify({
            data: {
              endpoints: [{ throughput_last_30m: { p50: 84.4 } }, { throughput_last_30m: { p50: 90.0 } }],
            },
          }),
          { status: 200 }
        );
      }
      return new Response('Not found', { status: 404 });
    });

    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const inMock = vi.fn().mockResolvedValue({ data: [], error: null });
    const selectMock = vi.fn().mockReturnValue({ in: inMock });
    const supabaseMock: SupabaseUpsertClient = {
      from: () => ({ select: selectMock, upsert: upsertMock }),
    };
    const warnings: string[] = [];

    const result = await syncBenchmarks({
      dryRun: false,
      now: new Date('2026-12-12T00:00:00Z'),
      fetchFn: fetchMock,
      supabaseClient: supabaseMock,
      env: { OPENROUTER_API_KEY: 'or-test-key' },
      logger: { info: () => {}, warn: (msg) => warnings.push(msg) },
    });

    expect(warnings.some((w) => /lmarena/i.test(w))).toBe(true);
    expect(result.rows).toHaveLength(1);
    expect(result.rows[0].gpqaDiamond).toBe(88);
    expect(result.rows[0].tokensPerSecond).toBe(87.2);
    expect(result.rows[0].provenance?.tokensPerSecond).toEqual({
      source: 'openrouter',
      sourceId: 'https://openrouter.ai/openai/gpt-6.2-astra',
      observedAt: '2026-12-12T00:00:00.000Z',
      method: 'measured',
      label: 'OpenRouter p50 (30m)',
    });
    expect(result.upsertedCount).toBe(1);
    expect(selectMock).toHaveBeenCalledWith('*');
    expect(inMock).toHaveBeenCalledWith('model_id', ['openai/gpt-6.2-astra']);
    expect(upsertMock).toHaveBeenCalledTimes(1);
  });

  it('preserves existing chatbotArenaElo and provenance when lmarena returns 429 while epoch-ai succeeds', async () => {
    const epochZip = buildTestZip([
      {
        name: 'gpqa_diamond.csv',
        content:
          'Model version,mean_score,Release date,Organization,Log viewer,id\n' +
          'gpt-6.2-astra_max,0.89,2026-12-09,OpenAI,https://logs.epoch.ai/gpt62,rec1\n',
      },
    ]);

    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === 'https://openrouter.ai/api/v1/models') {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 'openai/gpt-6.2-astra',
                name: 'GPT-6.2 Astra',
                created: Math.floor(Date.parse('2026-12-08T00:00:00Z') / 1000),
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url === 'https://epoch.ai/data/benchmark_data.zip') {
        return new Response(new Uint8Array(epochZip), { status: 200 });
      }
      if (url.startsWith('https://datasets-server.huggingface.co/rows')) {
        return new Response('rate limited', { status: 429 });
      }
      if (url.includes('leaderboards.json')) {
        return new Response(JSON.stringify({ leaderboards: [{ name: 'Verified', results: [] }] }), {
          status: 200,
        });
      }
      return new Response('Not found', { status: 404 });
    });

    const existingRow: ExternalBenchmarkRow = {
      model_id: 'openai/gpt-6.2-astra',
      sweBench: null,
      math500: 94.1,
      gpqaDiamond: 86.4,
      mmluPro: null,
      humanEval: null,
      chatbotArenaElo: 1525,
      tokensPerSecond: 87.2,
      provenance: {
        math500: {
          source: 'curated',
          sourceId: 'https://openai.com/gpt62',
          observedAt: '2026-12-08',
          method: 'reported',
        },
        gpqaDiamond: {
          source: 'epoch-ai',
          sourceId: 'https://logs.epoch.ai/gpt62-old',
          observedAt: '2026-12-08',
          method: 'reported',
        },
        chatbotArenaElo: {
          source: 'lmarena',
          sourceId: 'https://lmarena.ai/leaderboard',
          observedAt: '2026-12-08',
          method: 'measured',
          label: 'Chatbot Arena Elo',
        },
        tokensPerSecond: {
          source: 'openrouter',
          sourceId: 'https://openrouter.ai/openai/gpt-6.2-astra',
          observedAt: '2026-12-08',
          method: 'measured',
          label: 'OpenRouter p50 (30m)',
        },
      },
      updated_at: '2026-12-08T00:00:00.000Z',
    };

    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const inMock = vi.fn().mockResolvedValue({ data: [existingRow], error: null });
    const selectMock = vi.fn().mockReturnValue({ in: inMock });
    const supabaseMock: SupabaseUpsertClient = {
      from: () => ({ select: selectMock, upsert: upsertMock }),
    };

    const result = await syncBenchmarks({
      dryRun: false,
      now: new Date('2026-12-12T00:00:00Z'),
      fetchFn: fetchMock,
      supabaseClient: supabaseMock,
      env: {},
      logger: { info: () => {}, warn: () => {} },
    });

    expect(result.failedSources).toContain('lmarena');
    expect(selectMock).toHaveBeenCalledWith('*');
    expect(inMock).toHaveBeenCalledWith('model_id', ['openai/gpt-6.2-astra']);
    expect(upsertMock).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          model_id: 'openai/gpt-6.2-astra',
          gpqaDiamond: 89,
          chatbotArenaElo: 1525,
          tokensPerSecond: 87.2,
          math500: 94.1,
          provenance: expect.objectContaining({
            gpqaDiamond: expect.objectContaining({ observedAt: '2026-12-09' }),
            chatbotArenaElo: existingRow.provenance!.chatbotArenaElo,
            tokensPerSecond: existingRow.provenance!.tokensPerSecond,
            math500: existingRow.provenance!.math500,
          }),
        }),
      ],
      { onConflict: 'model_id' }
    );
  });

  it('throws without upserting when all 3 primary sources fail even if OPENROUTER_API_KEY succeeds', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      const url = String(input);
      if (url === 'https://openrouter.ai/api/v1/models') {
        return new Response(
          JSON.stringify({
            data: [
              {
                id: 'openai/gpt-6.2-astra',
                name: 'GPT-6.2 Astra',
                created: Math.floor(Date.parse('2026-12-08T00:00:00Z') / 1000),
              },
            ],
          }),
          { status: 200 }
        );
      }
      if (url === 'https://openrouter.ai/api/v1/models/openai/gpt-6.2-astra/endpoints') {
        return new Response(
          JSON.stringify({
            data: { endpoints: [{ throughput_last_30m: { p50: 88.0 } }] },
          }),
          { status: 200 }
        );
      }
      return new Response('down', { status: 503 });
    });

    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const supabaseMock: SupabaseUpsertClient = {
      from: () => ({ upsert: upsertMock }),
    };

    await expect(
      syncBenchmarks({
        dryRun: false,
        now: new Date('2026-12-12T00:00:00Z'),
        fetchFn: fetchMock,
        supabaseClient: supabaseMock,
        env: { OPENROUTER_API_KEY: 'or-test-key' },
        logger: { info: () => {}, warn: () => {} },
      })
    ).rejects.toThrow(/All external benchmark sources failed/i);

    expect(upsertMock).not.toHaveBeenCalled();
  });

  it('throws when all external benchmark sources fail', async () => {
    const fetchMock = vi.fn<typeof fetch>(async (input) => {
      if (String(input) === 'https://openrouter.ai/api/v1/models') {
        return new Response(JSON.stringify({ data: [] }), { status: 200 });
      }
      return new Response('down', { status: 503 });
    });

    await expect(
      syncBenchmarks({
        dryRun: true,
        fetchFn: fetchMock,
        env: {},
        logger: { info: () => {}, warn: () => {} },
      })
    ).rejects.toThrow(/All external benchmark sources failed/i);
  });

  it('throws a clear error in non-dry-run mode when Supabase credentials are missing', async () => {
    const fixtureDir = mkdtempSync(path.join(tmpdir(), 'fr-bench-nosupabase-'));
    try {
      writeFileSync(path.join(fixtureDir, 'openrouter.json'), JSON.stringify({ data: [] }), 'utf8');
      writeFileSync(
        path.join(fixtureDir, 'leaderboards.json'),
        JSON.stringify({ leaderboards: [{ name: 'Verified', results: [] }] }),
        'utf8'
      );

      await expect(
        syncBenchmarks({
          dryRun: false,
          fixtureDir,
          env: {},
          logger: { info: () => {}, warn: () => {} },
        })
      ).rejects.toThrow(/Missing Supabase environment variables/i);
    } finally {
      rmSync(fixtureDir, { recursive: true, force: true });
    }
  });
});

describe('upsertExternalBenchmarks', () => {
  it('normalizes unset benchmark columns to null and upserts with onConflict model_id', async () => {
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const fromMock = vi.fn().mockReturnValue({ upsert: upsertMock });
    const supabaseMock: SupabaseUpsertClient = { from: fromMock };

    const count = await upsertExternalBenchmarks(
      supabaseMock,
      [
        {
          model_id: 'openai/gpt-6.2-astra',
          gpqaDiamond: 86.4,
          provenance: {
            gpqaDiamond: {
              source: 'epoch-ai',
              sourceId: 'https://logs.epoch.ai/gpt62',
              observedAt: '2026-12-08',
              method: 'reported',
              label: 'GPQA Diamond (max)',
            },
          },
          updated_at: '2026-12-12T00:00:00.000Z',
        },
      ],
      new Date('2026-12-12T00:00:00Z')
    );

    expect(count).toBe(1);
    expect(fromMock).toHaveBeenCalledWith('external_benchmarks');
    expect(upsertMock).toHaveBeenCalledWith(
      [
        {
          model_id: 'openai/gpt-6.2-astra',
          sweBench: null,
          math500: null,
          gpqaDiamond: 86.4,
          mmluPro: null,
          humanEval: null,
          chatbotArenaElo: null,
          tokensPerSecond: null,
          provenance: {
            gpqaDiamond: {
              source: 'epoch-ai',
              sourceId: 'https://logs.epoch.ai/gpt62',
              observedAt: '2026-12-08',
              method: 'reported',
              label: 'GPQA Diamond (max)',
            },
          },
          updated_at: '2026-12-12T00:00:00.000Z',
        },
      ],
      { onConflict: 'model_id' }
    );
  });

  it('queries existing rows and merges when failedSources or endpointsSkipped is set', async () => {
    const existingRow: ExternalBenchmarkRow = {
      model_id: 'openai/gpt-6.2-astra',
      gpqaDiamond: 84,
      chatbotArenaElo: 1510,
      tokensPerSecond: 75,
      provenance: {
        gpqaDiamond: {
          source: 'epoch-ai',
          sourceId: 'https://logs.epoch.ai/old',
          observedAt: '2026-12-01',
          method: 'reported',
        },
        chatbotArenaElo: {
          source: 'lmarena',
          sourceId: 'https://lmarena.ai/old',
          observedAt: '2026-12-01',
          method: 'measured',
        },
        tokensPerSecond: {
          source: 'openrouter',
          sourceId: 'https://openrouter.ai/openai/gpt-6.2-astra',
          observedAt: '2026-12-01',
          method: 'measured',
        },
      },
    };
    const upsertMock = vi.fn().mockResolvedValue({ error: null });
    const inMock = vi.fn().mockResolvedValue({ data: [existingRow], error: null });
    const selectMock = vi.fn().mockReturnValue({ in: inMock });
    const supabaseMock: SupabaseUpsertClient = {
      from: vi.fn().mockReturnValue({ select: selectMock, upsert: upsertMock }),
    };

    const count = await upsertExternalBenchmarks(
      supabaseMock,
      [
        {
          model_id: 'openai/gpt-6.2-astra',
          gpqaDiamond: 88,
          provenance: {
            gpqaDiamond: {
              source: 'epoch-ai',
              sourceId: 'https://logs.epoch.ai/new',
              observedAt: '2026-12-09',
              method: 'reported',
            },
          },
        },
      ],
      new Date('2026-12-12T00:00:00Z'),
      { failedSources: ['lmarena'], endpointsSkipped: true }
    );

    expect(count).toBe(1);
    expect(selectMock).toHaveBeenCalledWith('*');
    expect(inMock).toHaveBeenCalledWith('model_id', ['openai/gpt-6.2-astra']);
    expect(upsertMock).toHaveBeenCalledWith(
      [
        expect.objectContaining({
          model_id: 'openai/gpt-6.2-astra',
          gpqaDiamond: 88,
          chatbotArenaElo: 1510,
          tokensPerSecond: 75,
          provenance: {
            gpqaDiamond: {
              source: 'epoch-ai',
              sourceId: 'https://logs.epoch.ai/new',
              observedAt: '2026-12-09',
              method: 'reported',
            },
            chatbotArenaElo: existingRow.provenance!.chatbotArenaElo,
            tokensPerSecond: existingRow.provenance!.tokensPerSecond,
          },
        }),
      ],
      { onConflict: 'model_id' }
    );
  });
});

describe('mergeWithExistingBenchmarkRows', () => {
  it('preserves gpqaDiamond and epoch-ai sweBench when epoch-ai fails unless incoming swe-bench is newer', () => {
    const existingRows: ExternalBenchmarkRow[] = [
      {
        model_id: 'openai/gpt-6.2-astra',
        gpqaDiamond: 86.4,
        sweBench: 80.5,
        provenance: {
          gpqaDiamond: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/gpqa',
            observedAt: '2026-12-08',
            method: 'reported',
          },
          sweBench: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/swe',
            observedAt: '2026-12-08',
            method: 'reported',
          },
        },
      },
      {
        model_id: 'anthropic/claude-fable-5.2',
        gpqaDiamond: 84.2,
        sweBench: 79.0,
        provenance: {
          gpqaDiamond: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/fable-gpqa',
            observedAt: '2026-12-08',
            method: 'reported',
          },
          sweBench: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/fable-swe',
            observedAt: '2026-12-08',
            method: 'reported',
          },
        },
      },
    ];

    const incomingRows: ExternalBenchmarkRow[] = [
      {
        model_id: 'openai/gpt-6.2-astra',
        sweBench: 78.2, // older swe-bench must NOT overwrite newer epoch-ai sweBench
        chatbotArenaElo: 1530,
        provenance: {
          sweBench: {
            source: 'swe-bench',
            sourceId: 'https://www.swebench.com/logs/gpt62',
            observedAt: '2026-12-07',
            method: 'reported',
          },
          chatbotArenaElo: {
            source: 'lmarena',
            sourceId: 'https://lmarena.ai/leaderboard',
            observedAt: '2026-12-10',
            method: 'measured',
          },
        },
      },
      {
        model_id: 'anthropic/claude-fable-5.2',
        sweBench: 82.1, // newer swe-bench MUST win over older epoch-ai sweBench
        provenance: {
          sweBench: {
            source: 'swe-bench',
            sourceId: 'https://www.swebench.com/logs/fable',
            observedAt: '2026-12-11',
            method: 'reported',
          },
        },
      },
    ];

    const merged = mergeWithExistingBenchmarkRows({
      incomingRows,
      existingRows,
      failedSources: ['epoch-ai'],
      endpointsSkipped: false,
    });

    expect(merged[0]).toMatchObject({
      model_id: 'openai/gpt-6.2-astra',
      gpqaDiamond: 86.4,
      sweBench: 80.5,
      chatbotArenaElo: 1530,
    });
    expect(merged[0].provenance?.sweBench?.source).toBe('epoch-ai');
    expect(merged[0].provenance?.gpqaDiamond?.source).toBe('epoch-ai');

    expect(merged[1]).toMatchObject({
      model_id: 'anthropic/claude-fable-5.2',
      gpqaDiamond: 84.2,
      sweBench: 82.1,
    });
    expect(merged[1].provenance?.sweBench?.source).toBe('swe-bench');
  });

  it('preserves swe-bench sweBench when swe-bench fails unless incoming epoch-ai is newer', () => {
    const existingRows: ExternalBenchmarkRow[] = [
      {
        model_id: 'openai/model-older-epoch',
        sweBench: 81.0,
        provenance: {
          sweBench: {
            source: 'swe-bench',
            sourceId: 'https://www.swebench.com/1',
            observedAt: '2026-12-10',
            method: 'reported',
          },
        },
      },
      {
        model_id: 'openai/model-newer-epoch',
        sweBench: 79.0,
        provenance: {
          sweBench: {
            source: 'swe-bench',
            sourceId: 'https://www.swebench.com/2',
            observedAt: '2026-12-08',
            method: 'reported',
          },
        },
      },
    ];

    const incomingRows: ExternalBenchmarkRow[] = [
      {
        model_id: 'openai/model-older-epoch',
        sweBench: 77.5,
        provenance: {
          sweBench: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/1',
            observedAt: '2026-12-06',
            method: 'reported',
          },
        },
      },
      {
        model_id: 'openai/model-newer-epoch',
        sweBench: 83.4,
        provenance: {
          sweBench: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/2',
            observedAt: '2026-12-11',
            method: 'reported',
          },
        },
      },
    ];

    const merged = mergeWithExistingBenchmarkRows({
      incomingRows,
      existingRows,
      failedSources: ['swe-bench'],
      endpointsSkipped: false,
    });

    expect(merged[0].sweBench).toBe(81.0);
    expect(merged[0].provenance?.sweBench?.source).toBe('swe-bench');
    expect(merged[1].sweBench).toBe(83.4);
    expect(merged[1].provenance?.sweBench?.source).toBe('epoch-ai');
  });

  it('preserves tokensPerSecond when openrouter-endpoints fails or is skipped, and carries over math500/mmluPro/humanEval', () => {
    const existingRows: ExternalBenchmarkRow[] = [
      {
        model_id: 'openai/gpt-6.2-astra',
        gpqaDiamond: 85,
        math500: 95.2,
        mmluPro: 88.4,
        humanEval: 93.0,
        tokensPerSecond: 112.5,
        provenance: {
          gpqaDiamond: {
            source: 'epoch-ai',
            sourceId: 'https://logs.epoch.ai/old',
            observedAt: '2026-12-01',
            method: 'reported',
          },
          math500: {
            source: 'curated',
            sourceId: 'https://openai.com/card',
            observedAt: '2026-12-01',
            method: 'reported',
          },
          tokensPerSecond: {
            source: 'openrouter',
            sourceId: 'https://openrouter.ai/openai/gpt-6.2-astra',
            observedAt: '2026-12-01',
            method: 'measured',
          },
        },
      },
    ];

    // Case 1: endpointsSkipped = true, epoch-ai succeeded and dropped gpqaDiamond
    const skippedMerged = mergeWithExistingBenchmarkRows({
      incomingRows: [
        {
          model_id: 'openai/gpt-6.2-astra',
          chatbotArenaElo: 1520,
          provenance: {
            chatbotArenaElo: {
              source: 'lmarena',
              sourceId: 'https://lmarena.ai',
              observedAt: '2026-12-12',
              method: 'measured',
            },
          },
        },
      ],
      existingRows,
      failedSources: [],
      endpointsSkipped: true,
    });

    expect(skippedMerged[0]).toEqual({
      model_id: 'openai/gpt-6.2-astra',
      sweBench: null,
      math500: 95.2,
      gpqaDiamond: null,
      mmluPro: 88.4,
      humanEval: 93.0,
      chatbotArenaElo: 1520,
      tokensPerSecond: 112.5,
      provenance: {
        math500: existingRows[0].provenance!.math500,
        chatbotArenaElo: {
          source: 'lmarena',
          sourceId: 'https://lmarena.ai',
          observedAt: '2026-12-12',
          method: 'measured',
        },
        tokensPerSecond: existingRows[0].provenance!.tokensPerSecond,
      },
    });

    // Case 2: openrouter-endpoints healthy and not skipped -> clears stale tokensPerSecond
    const healthyMerged = mergeWithExistingBenchmarkRows({
      incomingRows: [
        {
          model_id: 'openai/gpt-6.2-astra',
          gpqaDiamond: 86,
          provenance: {
            gpqaDiamond: {
              source: 'epoch-ai',
              sourceId: 'https://logs.epoch.ai/new',
              observedAt: '2026-12-12',
              method: 'reported',
            },
          },
        },
      ],
      existingRows,
      failedSources: [],
      endpointsSkipped: false,
    });

    expect(healthyMerged[0].tokensPerSecond).toBeNull();
    expect(healthyMerged[0].provenance?.tokensPerSecond).toBeUndefined();
    expect(healthyMerged[0].math500).toBe(95.2);
  });
});
