#!/usr/bin/env node
/**
 * FrontierRadar — Tier 1 external benchmark ingestion & Supabase upsert (CI).
 *
 * Fetches OpenRouter `/api/v1/models`, Epoch AI `benchmark_data.zip`,
 * LMArena Hugging Face `leaderboard-dataset`, SWE-bench `leaderboards.json`,
 * and optional OpenRouter `/endpoints` throughput (when `OPENROUTER_API_KEY`
 * is configured), runs deterministic matching in `src/domain/ingest/external.ts`,
 * logs diagnostic summaries, and upserts verified rows + per-metric provenance
 * into Supabase `external_benchmarks`.
 */
import { existsSync } from 'node:fs';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { inflateRawSync } from 'node:zlib';
import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import type { ExternalBenchmarkProvenance, ExternalBenchmarkRow } from '../src/domain/ingest/benchmarks';
import type { BenchmarkKey } from '../src/domain/types';
import {
  isFloatingAlias,
  matchExternalBenchmarks,
  parseEpochAiGpqaCsv,
  parseEpochAiMetadataCsv,
  parseEpochAiSweBenchCsv,
  parseLmArenaRows,
  parseOpenRouterEndpointsThroughput,
  parseSweBenchLeaderboardsJson,
  stripRoutingSuffixes,
  type BenchmarkMatchReport,
  type EpochModelMetadata,
  type ExternalCandidate,
  type LmArenaApiRow,
} from '../src/domain/ingest/external';
import { fetchOpenRouterModels } from '../src/domain/ingest/fetch';
import { isNoteworthy, type OpenRouterModel } from '../src/domain/ingest/openrouter';

export const OPENROUTER_MODELS_URL = 'https://openrouter.ai/api/v1/models';
export const EPOCH_ZIP_URL = 'https://epoch.ai/data/benchmark_data.zip';
export const LMARENA_ROWS_BASE_URL =
  'https://datasets-server.huggingface.co/rows?dataset=lmarena-ai%2Fleaderboard-dataset&config=text_style_control&split=latest';
export const SWEBENCH_LEADERBOARDS_URL =
  'https://raw.githubusercontent.com/SWE-bench/swe-bench.github.io/master/data/leaderboards.json';

const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_DIR_SIGNATURE = 0x02014b50;
const LOCAL_HEADER_SIGNATURE = 0x04034b50;
const PRIMARY_BENCHMARK_SOURCES = new Set(['epoch-ai', 'lmarena', 'swe-bench']);
const CARRIED_OVER_METRICS = ['math500', 'mmluPro', 'humanEval'] as const;

export interface SyncCliOptions {
  dryRun: boolean;
  fixtureDir?: string;
}

export interface SyncLogger {
  info: (message: string) => void;
  warn: (message: string) => void;
}

export interface SupabaseSelectQuery {
  in: (
    column: string,
    values: string[]
  ) => Promise<{ data: Record<string, unknown>[] | null; error: { message: string } | null }>;
}

export interface SupabaseUpsertTable {
  select?: (columns: string) => SupabaseSelectQuery;
  upsert: (
    values: Record<string, unknown>[],
    options?: { onConflict?: string }
  ) => Promise<{ error: { message: string } | null }>;
}

export interface MergeBenchmarkRowsOptions {
  incomingRows: ExternalBenchmarkRow[];
  existingRows: ExternalBenchmarkRow[];
  failedSources: readonly string[];
  endpointsSkipped: boolean;
}

export interface UpsertExternalBenchmarksOptions {
  failedSources?: readonly string[];
  endpointsSkipped?: boolean;
}

export interface SupabaseUpsertClient {
  from: (table: string) => SupabaseUpsertTable;
}

export interface SyncBenchmarksOptions {
  dryRun?: boolean;
  fixtureDir?: string;
  now?: Date;
  fetchFn?: typeof fetch;
  supabaseClient?: SupabaseUpsertClient;
  env?: Record<string, string | undefined>;
  logger?: SyncLogger;
  endpointConcurrency?: number;
  maxEndpointModels?: number;
  timeoutMs?: number;
}

export interface SyncBenchmarksResult {
  rows: ExternalBenchmarkRow[];
  report: BenchmarkMatchReport;
  upsertedCount: number;
  healthySources: string[];
  failedSources: string[];
}

export function parseCliArgs(argv: string[]): SyncCliOptions {
  let dryRun = false;
  let fixtureDir: string | undefined;

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (arg === '--dry-run') {
      dryRun = true;
    } else if (arg === '--fixture-dir') {
      const value = argv[i + 1];
      if (!value || value.startsWith('--')) {
        throw new Error('Missing path value after --fixture-dir');
      }
      fixtureDir = value;
      i++;
    } else if (arg.startsWith('--fixture-dir=')) {
      const value = arg.slice('--fixture-dir='.length);
      if (!value) {
        throw new Error('Missing path value after --fixture-dir=');
      }
      fixtureDir = value;
    }
  }

  return fixtureDir !== undefined ? { dryRun, fixtureDir } : { dryRun };
}

/**
 * Extract files from a PKZIP archive buffer using Node's built-in `node:zlib`.
 * Reads the Central Directory so entries using streaming data descriptors are
 * extracted reliably without pulling any external ZIP library.
 */
export function extractZipEntries(zipBuffer: Buffer): Map<string, Buffer> {
  if (zipBuffer.length < 22) {
    throw new Error('Invalid ZIP archive: buffer too small');
  }

  const minOffset = Math.max(0, zipBuffer.length - (22 + 65_535));
  let eocdOffset = -1;
  for (let i = zipBuffer.length - 22; i >= minOffset; i--) {
    if (zipBuffer.readUInt32LE(i) === EOCD_SIGNATURE) {
      eocdOffset = i;
      break;
    }
  }

  if (eocdOffset === -1) {
    throw new Error('Invalid ZIP archive: end of central directory not found');
  }

  const totalEntries = zipBuffer.readUInt16LE(eocdOffset + 10);
  const centralDirSize = zipBuffer.readUInt32LE(eocdOffset + 12);
  const centralDirOffset = zipBuffer.readUInt32LE(eocdOffset + 16);

  if (centralDirOffset + centralDirSize > zipBuffer.length) {
    throw new Error('Invalid ZIP archive: central directory exceeds buffer bounds');
  }

  const entries = new Map<string, Buffer>();
  let cursor = centralDirOffset;

  for (let i = 0; i < totalEntries; i++) {
    if (cursor + 46 > zipBuffer.length || zipBuffer.readUInt32LE(cursor) !== CENTRAL_DIR_SIGNATURE) {
      throw new Error(`Invalid ZIP archive: bad central directory header at offset ${cursor}`);
    }

    const compressionMethod = zipBuffer.readUInt16LE(cursor + 10);
    const compressedSize = zipBuffer.readUInt32LE(cursor + 20);
    const fileNameLength = zipBuffer.readUInt16LE(cursor + 28);
    const extraLength = zipBuffer.readUInt16LE(cursor + 30);
    const commentLength = zipBuffer.readUInt16LE(cursor + 32);
    const localHeaderOffset = zipBuffer.readUInt32LE(cursor + 42);

    const fileName = zipBuffer.toString('utf8', cursor + 46, cursor + 46 + fileNameLength);
    cursor += 46 + fileNameLength + extraLength + commentLength;

    if (fileName.endsWith('/')) continue;

    if (
      localHeaderOffset + 30 > zipBuffer.length ||
      zipBuffer.readUInt32LE(localHeaderOffset) !== LOCAL_HEADER_SIGNATURE
    ) {
      throw new Error(`Invalid ZIP archive: bad local file header for "${fileName}"`);
    }

    const localNameLen = zipBuffer.readUInt16LE(localHeaderOffset + 26);
    const localExtraLen = zipBuffer.readUInt16LE(localHeaderOffset + 28);
    const dataStart = localHeaderOffset + 30 + localNameLen + localExtraLen;
    const dataEnd = dataStart + compressedSize;

    if (dataEnd > zipBuffer.length) {
      throw new Error(`Invalid ZIP archive: compressed payload out of bounds for "${fileName}"`);
    }

    const compressedSlice = zipBuffer.subarray(dataStart, dataEnd);
    if (compressionMethod === 0) {
      entries.set(fileName, Buffer.from(compressedSlice));
    } else if (compressionMethod === 8) {
      entries.set(fileName, inflateRawSync(compressedSlice));
    } else {
      throw new Error(`Unsupported ZIP compression method ${compressionMethod} for "${fileName}"`);
    }
  }

  return entries;
}

export interface FetchLmArenaOptions {
  fetchFn?: typeof fetch;
  pageSize?: number;
  timeoutMs?: number;
  sleepFn?: (ms: number) => Promise<void>;
  maxRetries?: number;
}

interface HfDatasetsServerResponse {
  rows?: Array<{ row?: LmArenaApiRow } | LmArenaApiRow>;
  num_rows_total?: number;
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function parseRetryAfterMs(headerValue: string | null, attempt: number): number {
  if (headerValue) {
    const seconds = Number(headerValue);
    if (Number.isFinite(seconds) && seconds > 0) {
      return Math.min(seconds * 1000, 10_000);
    }
  }
  return Math.min(1000 * 2 ** attempt, 8_000);
}

function unwrapLmArenaPayload(payload: HfDatasetsServerResponse | LmArenaApiRow[]): LmArenaApiRow[] {
  if (Array.isArray(payload)) return payload;
  const rows: LmArenaApiRow[] = [];
  const rawEntries = Array.isArray(payload.rows) ? payload.rows : [];
  for (const item of rawEntries) {
    if (item && typeof item === 'object' && 'row' in item && item.row) {
      rows.push(item.row);
    } else if (item && typeof item === 'object') {
      rows.push(item as LmArenaApiRow);
    }
  }
  return rows;
}

/**
 * Fetch all rows of LMArena `text_style_control` (`latest` split) from the
 * Hugging Face Datasets Server JSON API via paginated `offset` + `length`.
 */
export async function fetchLmArenaRows({
  fetchFn = fetch,
  pageSize = 100,
  timeoutMs = 15_000,
  sleepFn = defaultSleep,
  maxRetries = 2,
}: FetchLmArenaOptions = {}): Promise<LmArenaApiRow[]> {
  const allRows: LmArenaApiRow[] = [];
  let offset = 0;
  const maxPages = 100;

  for (let page = 0; page < maxPages; page++) {
    const url = `${LMARENA_ROWS_BASE_URL}&offset=${offset}&length=${pageSize}`;
    let response: Response | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      const res = await fetchFn(url, {
        headers: { 'User-Agent': 'FrontierRadar-CI/1.0' },
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (res.status === 429 && attempt < maxRetries) {
        const delayMs = parseRetryAfterMs(res.headers.get('Retry-After'), attempt);
        await sleepFn(delayMs);
        continue;
      }
      response = res;
      break;
    }

    if (!response || !response.ok) {
      throw new Error(`LMArena Datasets Server responded with ${response?.status ?? 'unknown'}`);
    }

    const payload = (await response.json()) as HfDatasetsServerResponse | LmArenaApiRow[];
    if (Array.isArray(payload)) {
      allRows.push(...payload);
      break;
    }

    const pageRows = unwrapLmArenaPayload(payload);
    allRows.push(...pageRows);

    offset += pageRows.length;
    if (
      pageRows.length === 0 ||
      pageRows.length < pageSize ||
      (typeof payload.num_rows_total === 'number' && offset >= payload.num_rows_total)
    ) {
      break;
    }
  }

  return allRows;
}

function findZipEntryText(entries: Map<string, Buffer>, baseFileName: string): string | null {
  const exact = entries.get(baseFileName);
  if (exact) return exact.toString('utf8');

  const suffix = `/${baseFileName}`;
  for (const [name, buf] of entries.entries()) {
    if (name.endsWith(suffix) || name === baseFileName) {
      return buf.toString('utf8');
    }
  }
  return null;
}

async function fetchEpochAiData(
  fetchFn: typeof fetch,
  timeoutMs: number
): Promise<{ candidates: ExternalCandidate[]; metadata: Map<string, EpochModelMetadata> }> {
  const response = await fetchFn(EPOCH_ZIP_URL, { signal: AbortSignal.timeout(timeoutMs) });
  if (!response.ok) {
    throw new Error(`Epoch AI responded with ${response.status}`);
  }

  const zipBuffer = Buffer.from(await response.arrayBuffer());
  const entries = extractZipEntries(zipBuffer);

  const gpqaCsv = findZipEntryText(entries, 'gpqa_diamond.csv');
  const sweCsv = findZipEntryText(entries, 'swe_bench_verified.csv');
  const metaCsv = findZipEntryText(entries, 'model_metadata.csv');

  if (!gpqaCsv && !sweCsv) {
    throw new Error('Epoch AI ZIP did not contain gpqa_diamond.csv or swe_bench_verified.csv');
  }

  const candidates: ExternalCandidate[] = [
    ...(gpqaCsv ? parseEpochAiGpqaCsv(gpqaCsv) : []),
    ...(sweCsv ? parseEpochAiSweBenchCsv(sweCsv) : []),
  ];
  const metadata = metaCsv ? parseEpochAiMetadataCsv(metaCsv) : new Map<string, EpochModelMetadata>();

  return { candidates, metadata };
}

async function fetchSweBenchData(fetchFn: typeof fetch, timeoutMs: number): Promise<ExternalCandidate[]> {
  const response = await fetchFn(SWEBENCH_LEADERBOARDS_URL, {
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!response.ok) {
    throw new Error(`SWE-bench leaderboards.json responded with ${response.status}`);
  }
  const json = (await response.json()) as unknown;
  return parseSweBenchLeaderboardsJson(json);
}

function resolveEndpointsUrl(model: OpenRouterModel): string {
  const details = model.links?.details?.trim();
  if (details) {
    if (details.startsWith('http://') || details.startsWith('https://')) {
      return details;
    }
    if (details.startsWith('/')) {
      return `https://openrouter.ai${details}`;
    }
  }
  const baseId = stripRoutingSuffixes(model.id);
  return `https://openrouter.ai/api/v1/models/${baseId}/endpoints`;
}

async function fetchOpenRouterThroughputCandidates(
  models: OpenRouterModel[],
  apiKey: string,
  now: Date,
  fetchFn: typeof fetch,
  concurrency: number,
  maxModels: number,
  timeoutMs: number,
  logger: SyncLogger
): Promise<{ candidates: ExternalCandidate[]; failedCount: number }> {
  const eligible = [...models]
    .filter((model) => !isFloatingAlias(model.id) && isNoteworthy(model, now))
    .sort((a, b) => (b.created ?? 0) - (a.created ?? 0))
    .slice(0, maxModels);

  if (eligible.length === 0) return { candidates: [], failedCount: 0 };

  const observedAt = now.toISOString();
  const results: ExternalCandidate[] = [];
  let index = 0;
  let failedCount = 0;

  async function worker() {
    while (index < eligible.length) {
      const current = eligible[index++];
      const url = resolveEndpointsUrl(current);
      try {
        const response = await fetchFn(url, {
          headers: { Authorization: `Bearer ${apiKey}` },
          signal: AbortSignal.timeout(timeoutMs),
        });
        if (!response.ok) {
          failedCount++;
          logger.warn(`[syncBenchmarks] Skipping /endpoints for ${current.id}: HTTP ${response.status}`);
          continue;
        }
        const payload = (await response.json()) as unknown;
        const candidate = parseOpenRouterEndpointsThroughput(current.id, payload, observedAt);
        if (candidate) {
          results.push(candidate);
        }
      } catch (err) {
        failedCount++;
        logger.warn(`[syncBenchmarks] Skipping /endpoints for ${current.id}: ${(err as Error).message}`);
      }
    }
  }

  const workerCount = Math.max(1, Math.min(concurrency, eligible.length));
  await Promise.all(Array.from({ length: workerCount }, () => worker()));
  return { candidates: results, failedCount };
}

async function loadFromFixtureDir(
  fixtureDir: string,
  logger: SyncLogger
): Promise<{
  models: OpenRouterModel[];
  candidates: ExternalCandidate[];
  epochMetadata: Map<string, EpochModelMetadata>;
  healthySources: string[];
  failedSources: string[];
}> {
  const openRouterPath = path.join(fixtureDir, 'openrouter.json');
  if (!existsSync(openRouterPath)) {
    throw new Error(`Missing required openrouter.json in fixture directory: ${fixtureDir}`);
  }

  const rawOpenRouter = JSON.parse(await fs.readFile(openRouterPath, 'utf8')) as
    { data?: OpenRouterModel[] } | OpenRouterModel[];
  const models = Array.isArray(rawOpenRouter) ? rawOpenRouter : (rawOpenRouter.data ?? []);

  const candidates: ExternalCandidate[] = [];
  const healthySources: string[] = [];
  const failedSources: string[] = [];
  let epochMetadata = new Map<string, EpochModelMetadata>();

  const gpqaPath = path.join(fixtureDir, 'gpqa_diamond.csv');
  const sweCsvPath = path.join(fixtureDir, 'swe_bench_verified.csv');
  const metaCsvPath = path.join(fixtureDir, 'model_metadata.csv');

  if (existsSync(gpqaPath) || existsSync(sweCsvPath)) {
    if (existsSync(gpqaPath)) {
      candidates.push(...parseEpochAiGpqaCsv(await fs.readFile(gpqaPath, 'utf8')));
    }
    if (existsSync(sweCsvPath)) {
      candidates.push(...parseEpochAiSweBenchCsv(await fs.readFile(sweCsvPath, 'utf8')));
    }
    if (existsSync(metaCsvPath)) {
      epochMetadata = parseEpochAiMetadataCsv(await fs.readFile(metaCsvPath, 'utf8'));
    }
    healthySources.push('epoch-ai');
  }

  const lmArenaPath = path.join(fixtureDir, 'lmarena.json');
  if (existsSync(lmArenaPath)) {
    const lmPayload = JSON.parse(await fs.readFile(lmArenaPath, 'utf8')) as HfDatasetsServerResponse | LmArenaApiRow[];
    candidates.push(...parseLmArenaRows(unwrapLmArenaPayload(lmPayload)));
    healthySources.push('lmarena');
  }

  const sweJsonPath = path.join(fixtureDir, 'leaderboards.json');
  if (existsSync(sweJsonPath)) {
    const swePayload = JSON.parse(await fs.readFile(sweJsonPath, 'utf8')) as unknown;
    candidates.push(...parseSweBenchLeaderboardsJson(swePayload));
    healthySources.push('swe-bench');
  }

  if (healthySources.length === 0) {
    throw new Error(`No benchmark fixture files found in ${fixtureDir}`);
  }

  logger.info(`[syncBenchmarks] Loaded fixture sources (${healthySources.join(', ')}) from ${fixtureDir}`);

  return { models, candidates, epochMetadata, healthySources, failedSources };
}

function parseObservedAtMs(value?: string | null): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function isStrictlyNewerObservation(incomingObservedAt?: string | null, existingObservedAt?: string | null): boolean {
  const incomingMs = parseObservedAtMs(incomingObservedAt);
  const existingMs = parseObservedAtMs(existingObservedAt);
  if (incomingMs !== null && existingMs !== null) {
    return incomingMs > existingMs;
  }
  return incomingMs !== null && existingMs === null;
}

function toFiniteOrNull(value: unknown): number | null {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function resolveMetricEntry(
  incomingVal: number | null,
  incomingProv: ExternalBenchmarkProvenance | undefined,
  existingVal: number | null,
  existingProv: ExternalBenchmarkProvenance | undefined,
  shouldPreserveExisting: boolean
): { value: number | null; provenance?: ExternalBenchmarkProvenance } {
  if (incomingVal !== null) {
    return incomingProv ? { value: incomingVal, provenance: incomingProv } : { value: incomingVal };
  }
  if (shouldPreserveExisting && existingVal !== null) {
    return existingProv ? { value: existingVal, provenance: existingProv } : { value: existingVal };
  }
  return { value: null };
}

function resolveSweBenchEntry(
  incomingVal: number | null,
  incomingProv: ExternalBenchmarkProvenance | undefined,
  existingVal: number | null,
  existingProv: ExternalBenchmarkProvenance | undefined,
  failed: ReadonlySet<string>
): { value: number | null; provenance?: ExternalBenchmarkProvenance } {
  const existingSource = existingProv?.source;

  if (incomingVal === null) {
    const existingSourceFailed =
      (existingSource === 'epoch-ai' && failed.has('epoch-ai')) ||
      (existingSource === 'swe-bench' && failed.has('swe-bench')) ||
      (failed.has('epoch-ai') && failed.has('swe-bench'));
    if (existingSourceFailed && existingVal !== null) {
      return existingProv ? { value: existingVal, provenance: existingProv } : { value: existingVal };
    }
    return { value: null };
  }

  if (existingVal !== null) {
    if (existingSource === 'epoch-ai' && failed.has('epoch-ai')) {
      const incomingIsNewerSweBench =
        incomingProv?.source === 'swe-bench' &&
        isStrictlyNewerObservation(incomingProv.observedAt, existingProv?.observedAt);
      if (!incomingIsNewerSweBench) {
        return existingProv ? { value: existingVal, provenance: existingProv } : { value: existingVal };
      }
    } else if (existingSource === 'swe-bench' && failed.has('swe-bench')) {
      const incomingIsNewerEpoch =
        incomingProv?.source === 'epoch-ai' &&
        isStrictlyNewerObservation(incomingProv.observedAt, existingProv?.observedAt);
      if (!incomingIsNewerEpoch) {
        return existingProv ? { value: existingVal, provenance: existingProv } : { value: existingVal };
      }
    }
  }

  return incomingProv ? { value: incomingVal, provenance: incomingProv } : { value: incomingVal };
}

/**
 * Merge incoming matched benchmark rows with existing `external_benchmarks`
 * rows so partial source failures or skipped endpoints never overwrite intact
 * metrics and per-metric provenance with `null`.
 */
export function mergeWithExistingBenchmarkRows({
  incomingRows,
  existingRows,
  failedSources,
  endpointsSkipped,
}: MergeBenchmarkRowsOptions): ExternalBenchmarkRow[] {
  const failed = new Set(failedSources);
  const existingByModelId = new Map<string, ExternalBenchmarkRow>();
  for (const row of existingRows) {
    if (row?.model_id) existingByModelId.set(row.model_id, row);
  }

  return incomingRows.map((incoming) => {
    const existing = existingByModelId.get(incoming.model_id);
    if (!existing) return incoming;

    const incomingProv = incoming.provenance ?? {};
    const existingProv = existing.provenance ?? {};
    const mergedProv: Partial<Record<BenchmarkKey, ExternalBenchmarkProvenance>> = {};

    const sweBench = resolveSweBenchEntry(
      toFiniteOrNull(incoming.sweBench),
      incomingProv.sweBench,
      toFiniteOrNull(existing.sweBench),
      existingProv.sweBench,
      failed
    );
    if (sweBench.provenance) mergedProv.sweBench = sweBench.provenance;

    const gpqaDiamond = resolveMetricEntry(
      toFiniteOrNull(incoming.gpqaDiamond),
      incomingProv.gpqaDiamond,
      toFiniteOrNull(existing.gpqaDiamond),
      existingProv.gpqaDiamond,
      failed.has('epoch-ai')
    );
    if (gpqaDiamond.provenance) mergedProv.gpqaDiamond = gpqaDiamond.provenance;

    const chatbotArenaElo = resolveMetricEntry(
      toFiniteOrNull(incoming.chatbotArenaElo),
      incomingProv.chatbotArenaElo,
      toFiniteOrNull(existing.chatbotArenaElo),
      existingProv.chatbotArenaElo,
      failed.has('lmarena')
    );
    if (chatbotArenaElo.provenance) mergedProv.chatbotArenaElo = chatbotArenaElo.provenance;

    const tokensPerSecond = resolveMetricEntry(
      toFiniteOrNull(incoming.tokensPerSecond),
      incomingProv.tokensPerSecond,
      toFiniteOrNull(existing.tokensPerSecond),
      existingProv.tokensPerSecond,
      failed.has('openrouter-endpoints') || endpointsSkipped
    );
    if (tokensPerSecond.provenance) mergedProv.tokensPerSecond = tokensPerSecond.provenance;

    const carriedValues: Record<(typeof CARRIED_OVER_METRICS)[number], number | null> = {
      math500: null,
      mmluPro: null,
      humanEval: null,
    };
    for (const key of CARRIED_OVER_METRICS) {
      const resolved = resolveMetricEntry(
        toFiniteOrNull(incoming[key]),
        incomingProv[key],
        toFiniteOrNull(existing[key]),
        existingProv[key],
        true
      );
      carriedValues[key] = resolved.value;
      if (resolved.provenance) mergedProv[key] = resolved.provenance;
    }

    const updatedAt = incoming.updated_at ?? existing.updated_at;

    return {
      model_id: incoming.model_id,
      sweBench: sweBench.value,
      math500: carriedValues.math500,
      gpqaDiamond: gpqaDiamond.value,
      mmluPro: carriedValues.mmluPro,
      humanEval: carriedValues.humanEval,
      chatbotArenaElo: chatbotArenaElo.value,
      tokensPerSecond: tokensPerSecond.value,
      provenance: mergedProv,
      ...(updatedAt ? { updated_at: updatedAt } : {}),
    };
  });
}

/**
 * Normalize and upsert matched `ExternalBenchmarkRow` records into Supabase
 * `external_benchmarks`. When any source failed or endpoints were skipped,
 * queries existing rows per batch and preserves existing metrics/provenance
 * owned by the failed/skipped source.
 */
export async function upsertExternalBenchmarks(
  supabase: SupabaseUpsertClient,
  rows: ExternalBenchmarkRow[],
  now: Date = new Date(),
  options: UpsertExternalBenchmarksOptions = {}
): Promise<number> {
  if (rows.length === 0) return 0;

  const failedSources = options.failedSources ?? [];
  const endpointsSkipped = options.endpointsSkipped ?? false;
  const needsExistingMerge = failedSources.length > 0 || endpointsSkipped;

  const fallbackUpdatedAt = now.toISOString();
  const chunkSize = 200;
  let upsertedTotal = 0;

  for (let i = 0; i < rows.length; i += chunkSize) {
    const chunkRows = rows.slice(i, i + chunkSize);
    let effectiveRows = chunkRows;

    if (needsExistingMerge) {
      const table = supabase.from('external_benchmarks');
      if (typeof table.select !== 'function') {
        throw new Error('Supabase client table does not support select() required for partial-failure merge');
      }
      const modelIds = chunkRows.map((row) => row.model_id);
      const { data, error: selectError } = await table.select('*').in('model_id', modelIds);
      if (selectError) {
        throw new Error(`Failed to query existing external_benchmarks: ${selectError.message}`);
      }
      effectiveRows = mergeWithExistingBenchmarkRows({
        incomingRows: chunkRows,
        existingRows: (data ?? []) as unknown as ExternalBenchmarkRow[],
        failedSources,
        endpointsSkipped,
      });
    }

    const payload = effectiveRows.map((row) => ({
      model_id: row.model_id,
      sweBench: row.sweBench ?? null,
      math500: row.math500 ?? null,
      gpqaDiamond: row.gpqaDiamond ?? null,
      mmluPro: row.mmluPro ?? null,
      humanEval: row.humanEval ?? null,
      chatbotArenaElo: row.chatbotArenaElo ?? null,
      tokensPerSecond: row.tokensPerSecond ?? null,
      provenance: row.provenance ?? {},
      updated_at: row.updated_at ?? fallbackUpdatedAt,
    }));

    const { error } = await supabase.from('external_benchmarks').upsert(payload, { onConflict: 'model_id' });
    if (error) {
      throw new Error(`Failed to upsert external_benchmarks: ${error.message}`);
    }
    upsertedTotal += payload.length;
  }

  return upsertedTotal;
}

function logDiagnostics(report: BenchmarkMatchReport, logger: SyncLogger): void {
  logger.info(
    `[syncBenchmarks] Match summary: matched=${report.matchedCount}, skippedFloatingAliases=${report.skippedFloatingAliases.length}, ambiguousEffortTiers=${report.ambiguousEffortTiers.length}, unmatchedCandidates=${report.unmatchedCandidates.length}`
  );

  if (report.ambiguousEffortTiers.length > 0) {
    logger.warn(`[syncBenchmarks] Ambiguous effort tiers kept unknown (${report.ambiguousEffortTiers.length}):`);
    for (const item of report.ambiguousEffortTiers.slice(0, 15)) {
      const tiers = item.candidates
        .map((c) => `${c.rawModelName}=${c.value}${c.effortTier ? `(${c.effortTier})` : ''}`)
        .join(', ');
      logger.warn(`  - ${item.modelId} [${item.benchmark}]: ${tiers}`);
    }
  }

  if (report.unmatchedCandidates.length > 0) {
    logger.info(
      `[syncBenchmarks] Top unmatched candidates (${Math.min(15, report.unmatchedCandidates.length)} of ${report.unmatchedCandidates.length}):`
    );
    for (const item of report.unmatchedCandidates.slice(0, 15)) {
      logger.info(`  - [${item.source}/${item.benchmark}] ${item.rawModelName} (${item.reason})`);
    }
  }
}

export async function syncBenchmarks(options: SyncBenchmarksOptions = {}): Promise<SyncBenchmarksResult> {
  const {
    dryRun = false,
    fixtureDir,
    now = new Date(),
    fetchFn = fetch,
    supabaseClient,
    env = process.env,
    logger = {
      info: (msg) => console.log(msg),
      warn: (msg) => console.warn(msg),
    },
    endpointConcurrency = 4,
    maxEndpointModels = 50,
    timeoutMs = 20_000,
  } = options;

  let models: OpenRouterModel[];
  const candidates: ExternalCandidate[] = [];
  let epochMetadata = new Map<string, EpochModelMetadata>();
  const healthySources: string[] = [];
  const failedSources: string[] = [];

  if (fixtureDir) {
    const loaded = await loadFromFixtureDir(fixtureDir, logger);
    models = loaded.models;
    candidates.push(...loaded.candidates);
    epochMetadata = loaded.epochMetadata;
    healthySources.push(...loaded.healthySources);
    failedSources.push(...loaded.failedSources);
  } else {
    if (fetchFn === fetch) {
      models = await fetchOpenRouterModels(timeoutMs);
    } else {
      const res = await fetchFn(OPENROUTER_MODELS_URL, {
        signal: AbortSignal.timeout(timeoutMs),
      });
      if (!res.ok) {
        throw new Error(`OpenRouter responded with ${res.status}`);
      }
      const json = (await res.json()) as { data?: OpenRouterModel[] };
      models = json.data ?? [];
    }
    logger.info(`[syncBenchmarks] Fetched ${models.length} OpenRouter models.`);

    const [epochRes, lmRes, sweRes] = await Promise.allSettled([
      fetchEpochAiData(fetchFn, timeoutMs),
      fetchLmArenaRows({ fetchFn, timeoutMs }),
      fetchSweBenchData(fetchFn, timeoutMs),
    ]);

    if (epochRes.status === 'fulfilled') {
      candidates.push(...epochRes.value.candidates);
      epochMetadata = epochRes.value.metadata;
      healthySources.push('epoch-ai');
    } else {
      failedSources.push('epoch-ai');
      logger.warn(`[syncBenchmarks] Epoch AI fetch failed: ${epochRes.reason}`);
    }

    if (lmRes.status === 'fulfilled') {
      candidates.push(...parseLmArenaRows(lmRes.value));
      healthySources.push('lmarena');
    } else {
      failedSources.push('lmarena');
      logger.warn(`[syncBenchmarks] LMArena fetch failed: ${lmRes.reason}`);
    }

    if (sweRes.status === 'fulfilled') {
      candidates.push(...sweRes.value);
      healthySources.push('swe-bench');
    } else {
      failedSources.push('swe-bench');
      logger.warn(`[syncBenchmarks] SWE-bench fetch failed: ${sweRes.reason}`);
    }
  }

  let endpointsSkipped = false;
  const openRouterApiKey = env.OPENROUTER_API_KEY?.trim();
  if (!openRouterApiKey) {
    endpointsSkipped = true;
    logger.info('[syncBenchmarks] OPENROUTER_API_KEY is not set — skipping optional OpenRouter /endpoints throughput.');
  } else if (fixtureDir) {
    endpointsSkipped = true;
  } else {
    const { candidates: endpointCandidates, failedCount } = await fetchOpenRouterThroughputCandidates(
      models,
      openRouterApiKey,
      now,
      fetchFn,
      endpointConcurrency,
      maxEndpointModels,
      timeoutMs,
      logger
    );
    if (failedCount > 0) {
      failedSources.push('openrouter-endpoints');
    }
    if (endpointCandidates.length > 0) {
      candidates.push(...endpointCandidates);
      healthySources.push('openrouter-endpoints');
    }
  }

  const hasHealthyPrimarySource = healthySources.some((source) => PRIMARY_BENCHMARK_SOURCES.has(source));
  if (!hasHealthyPrimarySource) {
    throw new Error(`All external benchmark sources failed: no primary source succeeded (${failedSources.join(', ')})`);
  }

  const { rows, report } = matchExternalBenchmarks({
    models,
    candidates,
    epochMetadata,
    observedAt: now.toISOString(),
  });

  logDiagnostics(report, logger);

  if (dryRun) {
    logger.info(`[syncBenchmarks] Dry run — skipping Supabase upsert (${rows.length} rows prepared).`);
    return { rows, report, upsertedCount: 0, healthySources, failedSources };
  }

  let client = supabaseClient;
  if (!client) {
    const supabaseUrl = env.VITE_SUPABASE_URL;
    const supabaseServiceKey = env.SUPABASE_SERVICE_ROLE_KEY;
    if (!supabaseUrl || !supabaseServiceKey) {
      throw new Error('Missing Supabase environment variables (VITE_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY).');
    }
    client = createClient(supabaseUrl, supabaseServiceKey, {
      auth: { persistSession: false },
    }) as unknown as SupabaseUpsertClient;
  }

  const upsertedCount = await upsertExternalBenchmarks(client, rows, now, {
    failedSources,
    endpointsSkipped,
  });
  logger.info(`[syncBenchmarks] Upserted ${upsertedCount} benchmark rows into Supabase external_benchmarks.`);

  return { rows, report, upsertedCount, healthySources, failedSources };
}

const isMainModule = Boolean(process.argv[1]) && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isMainModule) {
  const __dirname = path.dirname(fileURLToPath(import.meta.url));
  const projectRoot = path.resolve(__dirname, '..');
  dotenv.config({ path: path.join(projectRoot, '.env.local') });

  const cliOptions = parseCliArgs(process.argv.slice(2));
  syncBenchmarks(cliOptions).catch((err) => {
    console.error('[syncBenchmarks] Fatal error:', err);
    process.exit(1);
  });
}
