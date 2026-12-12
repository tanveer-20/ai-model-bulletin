import { creatorForSourceId, creatorIdForName } from '../creators';
import type { BenchmarkKey, MeasurementMethod, SourceId } from '../types';
import type { ExternalBenchmarkProvenance, ExternalBenchmarkRow } from './benchmarks';
import { CURATED_BENCHMARK_ALIASES, type CuratedBenchmarkAlias } from './externalAliases';
import type { OpenRouterModel } from './openrouter';

/**
 * Pure, network-free parsers and deterministic matcher for external benchmark feeds.
 *
 * No `node:*` built-ins, `fetch`, or Supabase client imports may live here so the
 * domain stays safe to import in both browser tests and CI scripts.
 */

export interface ExternalCandidate {
  benchmark: BenchmarkKey;
  value: number;
  source: SourceId;
  sourceId: string;
  observedAt: string;
  method: MeasurementMethod;
  baseLabel: string;
  rawModelName: string;
  organization?: string;
  releaseDate?: string;
  modelGroup?: string;
  effortTier?: string;
  directModelId?: string;
}

export interface EpochModelMetadata {
  modelVersion: string;
  modelGroup?: string;
  displayName?: string;
  organization?: string;
  date?: string;
}

export interface LmArenaApiRow {
  model_name?: string;
  organization?: string;
  license?: string;
  rating?: number | null;
  rating_lower?: number | null;
  rating_upper?: number | null;
  variance?: number | null;
  vote_count?: number | null;
  rank?: number | null;
  category?: string;
  leaderboard_publish_date?: string;
  arena?: string;
  subset?: string;
}

const UNDERSCORE_EFFORT_RE = /_(minimal|low|medium|high|xhigh|max|\d+k)$/i;
const PAREN_EFFORT_RE = /\s*\((minimal|low|medium|high|xhigh|max|\d+k)(?:\s+effort)?\)\s*$/i;
const HYPHEN_XHIGH_RE = /-(xhigh)$/i;

/**
 * Extract an explicit reasoning-effort or token-budget tag from an upstream
 * model identifier without mistaking model names like `qwen3.7-max` for an
 * effort tier.
 */
export function extractEffortTier(rawName: string): {
  stem: string;
  effortTier?: string;
} {
  const trimmed = rawName.trim();

  const parenMatch = trimmed.match(PAREN_EFFORT_RE);
  if (parenMatch) {
    return {
      stem: trimmed.slice(0, parenMatch.index).trim(),
      effortTier: parenMatch[1].toLowerCase(),
    };
  }

  const underscoreMatch = trimmed.match(UNDERSCORE_EFFORT_RE);
  if (underscoreMatch) {
    return {
      stem: trimmed.slice(0, underscoreMatch.index).trim(),
      effortTier: underscoreMatch[1].toLowerCase(),
    };
  }

  const xhighMatch = trimmed.match(HYPHEN_XHIGH_RE);
  if (xhighMatch) {
    return {
      stem: trimmed.slice(0, xhighMatch.index).trim(),
      effortTier: xhighMatch[1].toLowerCase(),
    };
  }

  return { stem: trimmed };
}

/**
 * Minimal RFC-4180 CSV parser supporting quoted fields, embedded commas/newlines,
 * escaped `""` quotes, CRLF/LF line endings, and optional UTF-8 BOM.
 */
function parseCsvRows(csvText: string): string[][] {
  const text = csvText.replace(/^\uFEFF/, '');
  if (!text.trim()) return [];

  const rows: string[][] = [];
  let row: string[] = [];
  let field = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\r') {
      if (text[i + 1] === '\n') i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else {
      field += ch;
    }
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows;
}

function normalizeHeaderKey(header: string): string {
  return header
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, '_');
}

function parseCsvRecords(csvText: string): Record<string, string>[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0].map(normalizeHeaderKey);
  const records: Record<string, string>[] = [];

  for (let r = 1; r < rows.length; r++) {
    const cells = rows[r];
    if (cells.length === 1 && cells[0].trim() === '') continue;

    const record: Record<string, string> = {};
    for (let c = 0; c < headers.length; c++) {
      const key = headers[c];
      if (!key) continue;
      record[key] = (cells[c] ?? '').trim();
    }
    records.push(record);
  }

  return records;
}

function parseEpochAiScoreCsv(csvText: string, benchmark: BenchmarkKey, baseLabel: string): ExternalCandidate[] {
  const records = parseCsvRecords(csvText);
  const candidates: ExternalCandidate[] = [];

  for (const record of records) {
    const rawModelName = record.model_version ?? '';
    if (!rawModelName) continue;

    const rawScore = record.mean_score ?? '';
    if (!rawScore) continue;
    const meanScore = Number(rawScore);
    if (!Number.isFinite(meanScore) || meanScore < 0 || meanScore > 1) continue;

    const percentage = Math.round(meanScore * 1000) / 10;
    const releaseDate = record.release_date || undefined;
    const organization = record.organization || undefined;
    const logViewer = record.log_viewer || '';
    const recordId = record.id || rawModelName;
    const { effortTier } = extractEffortTier(rawModelName);

    const candidate: ExternalCandidate = {
      benchmark,
      value: percentage,
      source: 'epoch-ai',
      sourceId: logViewer || `epoch-ai:${recordId}`,
      observedAt: releaseDate ?? '',
      method: 'reported',
      baseLabel,
      rawModelName,
      ...(organization ? { organization } : {}),
      ...(releaseDate ? { releaseDate } : {}),
      ...(effortTier ? { effortTier } : {}),
    };

    candidates.push(candidate);
  }

  return candidates;
}

/** Parse Epoch AI `gpqa_diamond.csv` into `gpqaDiamond` candidates. */
export function parseEpochAiGpqaCsv(csvText: string): ExternalCandidate[] {
  return parseEpochAiScoreCsv(csvText, 'gpqaDiamond', 'GPQA Diamond');
}

/** Parse Epoch AI `swe_bench_verified.csv` into `sweBench` candidates. */
export function parseEpochAiSweBenchCsv(csvText: string): ExternalCandidate[] {
  return parseEpochAiScoreCsv(csvText, 'sweBench', 'SWE-bench Verified');
}

/** Parse Epoch AI `model_metadata.csv` keyed by `model_version`. */
export function parseEpochAiMetadataCsv(csvText: string): Map<string, EpochModelMetadata> {
  const map = new Map<string, EpochModelMetadata>();
  for (const record of parseCsvRecords(csvText)) {
    const modelVersion = record.model_version ?? '';
    if (!modelVersion) continue;
    map.set(modelVersion, {
      modelVersion,
      ...(record.model_group ? { modelGroup: record.model_group } : {}),
      ...(record.display_name ? { displayName: record.display_name } : {}),
      ...(record.organization ? { organization: record.organization } : {}),
      ...(record.date ? { date: record.date } : {}),
    });
  }
  return map;
}

const LMA_DATASET_URL = 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset?config=text_style_control';

/**
 * Parse LMArena `lmarena-ai/leaderboard-dataset` (`text_style_control`) rows,
 * filtering strictly to `category === 'overall'` and excluding non-text subsets.
 */
export function parseLmArenaRows(rows: LmArenaApiRow[]): ExternalCandidate[] {
  if (!Array.isArray(rows)) return [];
  const candidates: ExternalCandidate[] = [];

  for (const row of rows) {
    if (!row || typeof row !== 'object') continue;
    if (row.category?.trim().toLowerCase() !== 'overall') continue;

    const subset = (row.subset ?? row.arena ?? '').trim().toLowerCase();
    if (subset && subset !== 'text_style_control' && subset !== 'text') continue;

    const rawModelName = row.model_name?.trim() ?? '';
    if (!rawModelName) continue;

    if (typeof row.rating !== 'number' || !Number.isFinite(row.rating)) continue;

    const rankSuffix = typeof row.rank === 'number' && Number.isFinite(row.rank) ? `&rank=${row.rank}` : '';
    const { effortTier } = extractEffortTier(rawModelName);
    const organization = row.organization?.trim() || undefined;

    candidates.push({
      benchmark: 'chatbotArenaElo',
      value: Math.round(row.rating),
      source: 'lmarena',
      sourceId: `${LMA_DATASET_URL}${rankSuffix}`,
      observedAt: row.leaderboard_publish_date?.trim() ?? '',
      method: 'reported',
      baseLabel: 'Chatbot Arena Elo (Style Control)',
      rawModelName,
      ...(organization ? { organization } : {}),
      ...(effortTier ? { effortTier } : {}),
    });
  }

  return candidates;
}

interface SweBenchResultItem {
  name?: unknown;
  resolved?: unknown;
  date?: unknown;
  logs?: unknown;
  site?: unknown;
  folder?: unknown;
}

interface SweBenchSplit {
  name?: unknown;
  results?: unknown;
}

/**
 * Parse `SWE-bench/swe-bench.github.io` `leaderboards.json`, selecting only the
 * `Verified` leaderboard split.
 */
export function parseSweBenchLeaderboardsJson(json: unknown): ExternalCandidate[] {
  if (!json || typeof json !== 'object') return [];

  const record = json as {
    leaderboards?: unknown;
    Verified?: { results?: unknown };
  };

  let results: unknown[] | null = null;
  if (Array.isArray(record.leaderboards)) {
    const verifiedSplit = (record.leaderboards as SweBenchSplit[]).find(
      (split) => split && typeof split.name === 'string' && split.name.trim().toLowerCase() === 'verified'
    );
    if (verifiedSplit && Array.isArray(verifiedSplit.results)) {
      results = verifiedSplit.results;
    }
  } else if (record.Verified && Array.isArray(record.Verified.results)) {
    results = record.Verified.results;
  }

  if (!results) return [];

  const candidates: ExternalCandidate[] = [];
  for (const item of results) {
    if (!item || typeof item !== 'object') continue;
    const entry = item as SweBenchResultItem;

    const rawModelName = typeof entry.name === 'string' ? entry.name.trim() : '';
    if (!rawModelName) continue;

    let resolved: number;
    if (typeof entry.resolved === 'number') {
      resolved = entry.resolved;
    } else if (typeof entry.resolved === 'string' && entry.resolved.trim() !== '') {
      resolved = Number(entry.resolved);
    } else {
      continue;
    }
    if (!Number.isFinite(resolved) || resolved < 0 || resolved > 100) continue;

    const logs = typeof entry.logs === 'string' ? entry.logs.trim() : '';
    const site = typeof entry.site === 'string' ? entry.site.trim() : '';
    const folder = typeof entry.folder === 'string' ? entry.folder.trim() : '';
    const sourceId =
      logs ||
      site ||
      (folder
        ? `https://github.com/SWE-bench/experiments/tree/main/evaluation/verified/${folder}`
        : 'https://www.swebench.com/');

    const observedAt = typeof entry.date === 'string' ? entry.date.trim() : '';
    const { effortTier } = extractEffortTier(rawModelName);

    candidates.push({
      benchmark: 'sweBench',
      value: Math.round(resolved * 10) / 10,
      source: 'swe-bench',
      sourceId,
      observedAt,
      method: 'reported',
      baseLabel: 'SWE-bench Verified',
      rawModelName,
      ...(effortTier ? { effortTier } : {}),
    });
  }

  return candidates;
}

/**
 * Parse OpenRouter `/api/v1/models/{author}/{slug}/endpoints` payload.
 *
 * Computes the median `throughput_last_30m.p50` across endpoints with finite
 * positive `p50` values (rounded to 1 decimal place), returning `null` when
 * throughput stats are absent or unauthenticated (`null`).
 */
export function parseOpenRouterEndpointsThroughput(
  modelId: string,
  payload: unknown,
  observedAt: string
): ExternalCandidate | null {
  if (!payload || typeof payload !== 'object') return null;

  const obj = payload as {
    data?: { endpoints?: unknown };
    endpoints?: unknown;
  };
  const endpointsRaw = Array.isArray(obj.data?.endpoints)
    ? obj.data.endpoints
    : Array.isArray(obj.endpoints)
      ? obj.endpoints
      : null;
  if (!endpointsRaw) return null;

  const p50s: number[] = [];
  for (const endpoint of endpointsRaw) {
    if (!endpoint || typeof endpoint !== 'object') continue;
    const throughput = (endpoint as { throughput_last_30m?: unknown }).throughput_last_30m;
    if (!throughput || typeof throughput !== 'object') continue;
    const p50 = (throughput as { p50?: unknown }).p50;
    if (typeof p50 === 'number' && Number.isFinite(p50) && p50 > 0) {
      p50s.push(p50);
    }
  }

  if (p50s.length === 0) return null;

  p50s.sort((a, b) => a - b);
  const mid = Math.floor(p50s.length / 2);
  const median = p50s.length % 2 === 1 ? p50s[mid] : (p50s[mid - 1] + p50s[mid]) / 2;

  return {
    benchmark: 'tokensPerSecond',
    value: Math.round(median * 10) / 10,
    source: 'openrouter',
    sourceId: `https://openrouter.ai/${modelId}`,
    observedAt,
    method: 'measured',
    baseLabel: 'OpenRouter p50 (30m)',
    rawModelName: modelId,
    directModelId: modelId,
  };
}

export interface AmbiguousEffortTierDiagnostic {
  modelId: string;
  benchmark: BenchmarkKey;
  candidates: Array<{
    source: SourceId;
    rawModelName: string;
    effortTier?: string;
    value: number;
    observedAt: string;
  }>;
}

export interface UnmatchedCandidateDiagnostic {
  source: SourceId;
  benchmark: BenchmarkKey;
  rawModelName: string;
  organization?: string;
  reason: string;
}

export interface BenchmarkMatchReport {
  matchedCount: number;
  unmatchedCandidates: UnmatchedCandidateDiagnostic[];
  ambiguousEffortTiers: AmbiguousEffortTierDiagnostic[];
  skippedFloatingAliases: string[];
}

export interface MatchExternalBenchmarksOptions {
  models: OpenRouterModel[];
  candidates: ExternalCandidate[];
  epochMetadata?: Map<string, EpochModelMetadata>;
  aliases?: readonly CuratedBenchmarkAlias[];
  /** Optional ±N days proximity gate on structural fallback when dates are present. Defaults to 14. */
  dateProximityDays?: number;
  /** Fallback ISO timestamp/date if a candidate omits observedAt. */
  observedAt?: string;
}

export interface MatchExternalBenchmarksResult {
  rows: ExternalBenchmarkRow[];
  report: BenchmarkMatchReport;
}

export { CURATED_BENCHMARK_ALIASES, type CuratedBenchmarkAlias };

const ROUTING_SUFFIX_RE = /:(?:free|batch|tee|extended|thinking)$/i;
const TRAILING_DATE_TAG_RE = /-(?:\d{8}|\d{4}-\d{2}-\d{2})$/;
const MS_PER_DAY = 86_400_000;

/**
 * Strip OpenRouter routing variant suffixes (`:free`, `:batch`, `:tee`,
 * `:extended`, `:thinking`) from a model identifier.
 */
export function stripRoutingSuffixes(id: string): string {
  return id.trim().replace(ROUTING_SUFFIX_RE, '');
}

/**
 * Return true when an OpenRouter model identifier is a floating alias
 * (`~*` or `*-latest`, including routing-suffixed variants).
 */
export function isFloatingAlias(id: string): boolean {
  const trimmed = id.trim();
  const baseId = stripRoutingSuffixes(trimmed);
  return trimmed.startsWith('~') || baseId.toLowerCase().endsWith('-latest');
}

const EXTERNAL_ORG_CREATORS: Record<string, string> = {
  amazon: 'amazon',
  alibaba: 'alibaba',
  'alibaba cloud': 'alibaba',
  'alibaba qwen': 'alibaba',
  qwen: 'alibaba',
  'z.ai': 'z-ai',
  'z ai': 'z-ai',
  zhipu: 'z-ai',
  'zhipu ai': 'z-ai',
  'anthropic, inc.': 'anthropic',
  'openai, inc.': 'openai',
};

const FAMILY_PREFIX_CREATORS: Array<[RegExp, string]> = [
  [/^claude\b/i, 'anthropic'],
  [/^(?:gpt|o1|o3|o4)\b/i, 'openai'],
  [/^(?:gemini|gemma)\b/i, 'google'],
  [/^llama\b/i, 'meta'],
  [/^deepseek\b/i, 'deepseek'],
  [/^grok\b/i, 'xai'],
  [/^(?:mistral|mixtral|codestral|devstral)\b/i, 'mistral'],
  [/^(?:qwen|qwq)\b/i, 'alibaba'],
  [/^kimi\b/i, 'moonshot'],
  [/^minimax\b/i, 'minimax'],
  [/^glm\b/i, 'z-ai'],
];

function normalizeStem(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[\s_.]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

function slugAfterNamespace(id: string): string {
  const idx = id.indexOf('/');
  return idx >= 0 ? id.slice(idx + 1) : id;
}

function resolveOrgCreatorId(organization: string): string {
  const normalizedOrg = organization.trim().toLowerCase();
  const mapped = EXTERNAL_ORG_CREATORS[normalizedOrg];
  if (mapped) return mapped;

  return creatorIdForName(organization);
}

function resolveCandidateCreatorId(stem: string, organization?: string): string {
  if (stem.includes('/')) {
    return creatorForSourceId(stem).id;
  }

  if (organization) {
    const byOrg = resolveOrgCreatorId(organization);
    if (byOrg !== 'community') return byOrg;
  }

  const normalized = normalizeStem(stem);
  for (const [pattern, creatorId] of FAMILY_PREFIX_CREATORS) {
    if (pattern.test(normalized)) return creatorId;
  }

  return 'community';
}

interface TokenSignature {
  wordsKey: string;
  numbersKey: string;
}

function computeTokenSignature(rawSlug: string): TokenSignature | null {
  const tokens = normalizeStem(rawSlug)
    .split(/[^a-z0-9]+/)
    .filter(Boolean);
  if (tokens.length === 0) return null;

  const words: string[] = [];
  const numbers: string[] = [];
  for (const token of tokens) {
    if (/^\d+$/.test(token)) numbers.push(token);
    else words.push(token);
  }

  if (numbers.length === 0) return null;

  words.sort();
  return {
    wordsKey: words.join('|'),
    numbersKey: numbers.join('.'),
  };
}

function parseDateMs(value?: string): number | null {
  if (!value) return null;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : null;
}

interface NormalizedOpenRouterModel {
  model: OpenRouterModel;
  baseId: string;
  baseIdLower: string;
  canonicalSlugLower?: string;
  huggingFaceIdLower?: string;
  creatorId: string;
  baseSlugNorm: string;
  canonicalSlugNorm?: string;
  canonicalSlugUndatedNorm?: string;
  hfRepoNorm?: string;
  tokenSignature: TokenSignature | null;
  createdAtMs: number | null;
}

function prepareOpenRouterModel(model: OpenRouterModel): NormalizedOpenRouterModel {
  const baseId = stripRoutingSuffixes(model.id);
  const canonicalSlug = model.canonical_slug ? stripRoutingSuffixes(model.canonical_slug) : undefined;
  const huggingFaceId = model.hugging_face_id?.trim() || undefined;
  const creatorId = creatorForSourceId(baseId, model.name).id;
  const baseSlug = slugAfterNamespace(baseId);
  const canonicalSlugPart = canonicalSlug ? slugAfterNamespace(canonicalSlug) : undefined;
  const canonicalSlugNorm = canonicalSlugPart ? normalizeStem(canonicalSlugPart) : undefined;
  const canonicalSlugUndatedNorm = canonicalSlugNorm ? canonicalSlugNorm.replace(TRAILING_DATE_TAG_RE, '') : undefined;
  const hfRepoNorm = huggingFaceId ? normalizeStem(slugAfterNamespace(huggingFaceId)) : undefined;

  return {
    model,
    baseId,
    baseIdLower: baseId.toLowerCase(),
    canonicalSlugLower: canonicalSlug?.toLowerCase(),
    huggingFaceIdLower: huggingFaceId?.toLowerCase(),
    creatorId,
    baseSlugNorm: normalizeStem(baseSlug),
    canonicalSlugNorm,
    canonicalSlugUndatedNorm,
    hfRepoNorm,
    tokenSignature: computeTokenSignature(baseSlug),
    createdAtMs: typeof model.created === 'number' && Number.isFinite(model.created) ? model.created * 1000 : null,
  };
}

interface MatchedAttachment {
  candidate: ExternalCandidate;
  alias?: CuratedBenchmarkAlias;
}

function uniqueBaseIds(targets: NormalizedOpenRouterModel[]): Set<string> {
  return new Set(targets.map((t) => t.baseIdLower));
}

function matchesAliasCreator(
  alias: CuratedBenchmarkAlias,
  targets: NormalizedOpenRouterModel[],
  stem: string,
  effectiveOrg: string | undefined,
  matchedNamespacedExtId: boolean
): boolean {
  const expectedCreatorIds =
    targets.length > 0
      ? new Set(targets.map((t) => t.creatorId))
      : new Set([creatorForSourceId(alias.openRouterId).id]);

  if (effectiveOrg && effectiveOrg.trim() !== '') {
    const orgCreatorId = resolveOrgCreatorId(effectiveOrg);
    if (!expectedCreatorIds.has(orgCreatorId)) return false;
  }

  if (stem.includes('/') && !matchedNamespacedExtId) {
    const stemCreatorId = creatorForSourceId(stem).id;
    if (!expectedCreatorIds.has(stemCreatorId)) return false;
  }

  if (!effectiveOrg && !stem.includes('/')) {
    const inferredCreatorId = resolveCandidateCreatorId(stem, undefined);
    if (inferredCreatorId !== 'community' && !expectedCreatorIds.has(inferredCreatorId)) {
      return false;
    }
  }

  return true;
}

function findCuratedAliasMatch(
  stem: string,
  modelGroup: string | undefined,
  effectiveOrg: string | undefined,
  aliases: readonly CuratedBenchmarkAlias[],
  preparedModels: NormalizedOpenRouterModel[]
): { targets: NormalizedOpenRouterModel[]; alias: CuratedBenchmarkAlias } | null {
  const stemLower = stem.trim().toLowerCase();
  const stemNorm = normalizeStem(stem);
  const groupLower = modelGroup?.trim().toLowerCase();
  const groupNorm = modelGroup ? normalizeStem(modelGroup) : undefined;

  for (const alias of aliases) {
    let matchedExtId: string | undefined;
    for (const extId of alias.externalIds) {
      const extLower = extId.trim().toLowerCase();
      const extNorm = normalizeStem(extId);
      if (
        extLower === stemLower ||
        extNorm === stemNorm ||
        (groupLower !== undefined && extLower === groupLower) ||
        (groupNorm !== undefined && extNorm === groupNorm)
      ) {
        matchedExtId = extId;
        break;
      }
    }
    if (matchedExtId === undefined) continue;

    const targetIdLower = alias.openRouterId.trim().toLowerCase();
    const targets = preparedModels.filter(
      (m) =>
        m.baseIdLower === targetIdLower ||
        m.canonicalSlugLower === targetIdLower ||
        m.huggingFaceIdLower === targetIdLower
    );
    if (!matchesAliasCreator(alias, targets, stem, effectiveOrg, matchedExtId.includes('/'))) {
      continue;
    }
    return { targets, alias };
  }

  return null;
}

function resolveCandidateTargets(
  candidate: ExternalCandidate,
  preparedModels: NormalizedOpenRouterModel[],
  aliases: readonly CuratedBenchmarkAlias[],
  epochMetadata: Map<string, EpochModelMetadata> | undefined,
  dateProximityDays: number
): { targets: NormalizedOpenRouterModel[]; alias?: CuratedBenchmarkAlias; unmatchedReason?: string } {
  if (candidate.directModelId) {
    const targets = preparedModels.filter((m) => m.model.id === candidate.directModelId);
    if (targets.length === 0) {
      return { targets: [], unmatchedReason: 'no-matching-openrouter-id' };
    }
    return { targets };
  }

  const meta = epochMetadata?.get(candidate.rawModelName);
  const { stem } = extractEffortTier(candidate.rawModelName);
  const stemLower = stem.trim().toLowerCase();
  const stemNorm = normalizeStem(slugAfterNamespace(stem));
  const fullStemNorm = normalizeStem(stem);
  const effectiveOrg = candidate.organization ?? meta?.organization;
  const effectiveReleaseDate = candidate.releaseDate ?? meta?.date;
  const effectiveModelGroup = candidate.modelGroup ?? meta?.modelGroup;

  // Step 3a: Curated alias table
  const aliasMatch = findCuratedAliasMatch(stem, effectiveModelGroup, effectiveOrg, aliases, preparedModels);
  if (aliasMatch) {
    if (aliasMatch.targets.length === 0) {
      return { targets: [], unmatchedReason: 'curated-alias-target-absent' };
    }
    return { targets: aliasMatch.targets, alias: aliasMatch.alias };
  }

  const candidateCreatorId = resolveCandidateCreatorId(stem, effectiveOrg);

  // Step 3b: Direct hugging_face_id or canonical_slug match
  const hfExact = preparedModels.filter(
    (m) =>
      m.huggingFaceIdLower === stemLower ||
      (m.hfRepoNorm !== undefined && m.creatorId === candidateCreatorId && m.hfRepoNorm === stemNorm)
  );
  if (hfExact.length > 0 && uniqueBaseIds(hfExact).size === 1) {
    return { targets: hfExact };
  }

  const canonicalExact = preparedModels.filter(
    (m) =>
      m.creatorId === candidateCreatorId && (m.canonicalSlugNorm === stemNorm || m.canonicalSlugNorm === fullStemNorm)
  );
  if (canonicalExact.length > 0 && uniqueBaseIds(canonicalExact).size === 1) {
    return { targets: canonicalExact };
  }

  const canonicalUndated = preparedModels.filter(
    (m) =>
      m.creatorId === candidateCreatorId &&
      m.canonicalSlugUndatedNorm !== undefined &&
      m.canonicalSlugUndatedNorm === stemNorm
  );
  if (canonicalUndated.length > 0 && uniqueBaseIds(canonicalUndated).size === 1) {
    return { targets: canonicalUndated };
  }

  // Step 3c: Exact deterministic structural normalization
  if (candidateCreatorId === 'community') {
    return { targets: [], unmatchedReason: 'unknown-creator' };
  }

  const releaseDateMs = parseDateMs(effectiveReleaseDate);
  const passesDateProximity = (m: NormalizedOpenRouterModel): boolean => {
    if (releaseDateMs === null || m.createdAtMs === null) return true;
    const diffDays = Math.abs(m.createdAtMs - releaseDateMs) / MS_PER_DAY;
    return diffDays <= dateProximityDays;
  };

  let structuralMatches = preparedModels.filter(
    (m) => m.creatorId === candidateCreatorId && m.baseSlugNorm === stemNorm
  );

  if (structuralMatches.length === 0) {
    const candidateSig = computeTokenSignature(slugAfterNamespace(stem));
    if (candidateSig) {
      structuralMatches = preparedModels.filter(
        (m) =>
          m.creatorId === candidateCreatorId &&
          m.tokenSignature !== null &&
          m.tokenSignature.wordsKey === candidateSig.wordsKey &&
          m.tokenSignature.numbersKey === candidateSig.numbersKey
      );
    }
  }

  if (structuralMatches.length === 0) {
    return { targets: [], unmatchedReason: 'no-structural-match' };
  }

  const dateFiltered = structuralMatches.filter(passesDateProximity);
  if (dateFiltered.length === 0) {
    return { targets: [], unmatchedReason: 'release-date-outside-window' };
  }

  if (uniqueBaseIds(dateFiltered).size > 1) {
    return { targets: [], unmatchedReason: 'ambiguous-model-match' };
  }

  return { targets: dateFiltered };
}

function compareCandidates(a: ExternalCandidate, b: ExternalCandidate, benchmark: BenchmarkKey): number {
  const dateA = parseDateMs(a.observedAt);
  const dateB = parseDateMs(b.observedAt);

  if (dateA !== null && dateB !== null && dateA !== dateB) {
    return dateB - dateA;
  }
  if (dateA !== null && dateB === null) return -1;
  if (dateA === null && dateB !== null) return 1;

  if (benchmark === 'sweBench' && a.source !== b.source) {
    if (a.source === 'epoch-ai') return -1;
    if (b.source === 'epoch-ai') return 1;
  }

  const aIsHttp = a.sourceId.startsWith('http');
  const bIsHttp = b.sourceId.startsWith('http');
  if (aIsHttp !== bIsHttp) return aIsHttp ? -1 : 1;

  return 0;
}

function hasAmbiguousEffortTiers(candidates: ExternalCandidate[]): boolean {
  const explicitTiers = new Set<string>();
  const tiersBySource = new Map<SourceId, Set<string>>();

  for (const c of candidates) {
    const tierKey = c.effortTier?.toLowerCase() ?? '';
    if (tierKey) explicitTiers.add(tierKey);

    let perSource = tiersBySource.get(c.source);
    if (!perSource) {
      perSource = new Set<string>();
      tiersBySource.set(c.source, perSource);
    }
    perSource.add(tierKey);
  }

  if (explicitTiers.size > 1) return true;
  for (const tiers of tiersBySource.values()) {
    if (tiers.size > 1) return true;
  }
  return false;
}

function applyEffortTierRule(attachments: MatchedAttachment[], benchmark: BenchmarkKey): ExternalCandidate[] {
  const explicitTier = attachments
    .map((a) => a.alias?.effortTierByBenchmark?.[benchmark] ?? a.alias?.defaultEffortTier)
    .find((tier): tier is string => Boolean(tier));

  const candidates = attachments.map((a) => a.candidate);
  if (!explicitTier) return candidates;

  const targetTier = explicitTier.toLowerCase();
  const hasAnyTagged = candidates.some((c) => Boolean(c.effortTier));
  if (!hasAnyTagged) return candidates;

  return candidates.filter((c) => c.effortTier?.toLowerCase() === targetTier);
}

/**
 * Deterministically match normalized external benchmark candidates against
 * OpenRouter releases using the 4-step resolution pipeline.
 */
export function matchExternalBenchmarks({
  models,
  candidates,
  epochMetadata,
  aliases = CURATED_BENCHMARK_ALIASES,
  dateProximityDays = 14,
  observedAt: fallbackObservedAt = '',
}: MatchExternalBenchmarksOptions): MatchExternalBenchmarksResult {
  const skippedFloatingAliases: string[] = [];
  const preparedModels: NormalizedOpenRouterModel[] = [];

  // Step 1 & Step 2: exclude floating aliases, normalize routing suffixes
  for (const model of models) {
    if (isFloatingAlias(model.id)) {
      skippedFloatingAliases.push(model.id);
      continue;
    }
    preparedModels.push(prepareOpenRouterModel(model));
  }

  const unmatchedCandidates: UnmatchedCandidateDiagnostic[] = [];
  const buckets = new Map<string, Map<BenchmarkKey, MatchedAttachment[]>>();

  // Step 3: resolve each candidate to OpenRouter release(s)
  for (const rawCandidate of candidates) {
    if (!Number.isFinite(rawCandidate.value)) continue;

    const meta = epochMetadata?.get(rawCandidate.rawModelName);
    const extracted = extractEffortTier(rawCandidate.rawModelName);
    const fallbackMetaDate =
      rawCandidate.source === 'epoch-ai' &&
      !rawCandidate.observedAt &&
      rawCandidate.releaseDate === undefined &&
      meta?.date
        ? meta.date
        : undefined;
    const candidate: ExternalCandidate =
      (rawCandidate.effortTier || !extracted.effortTier) && !fallbackMetaDate
        ? rawCandidate
        : {
            ...rawCandidate,
            ...(!rawCandidate.effortTier && extracted.effortTier ? { effortTier: extracted.effortTier } : {}),
            ...(fallbackMetaDate ? { observedAt: fallbackMetaDate } : {}),
          };

    const resolution = resolveCandidateTargets(candidate, preparedModels, aliases, epochMetadata, dateProximityDays);

    if (resolution.targets.length === 0) {
      unmatchedCandidates.push({
        source: candidate.source,
        benchmark: candidate.benchmark,
        rawModelName: candidate.rawModelName,
        ...(candidate.organization ? { organization: candidate.organization } : {}),
        reason: resolution.unmatchedReason ?? 'unmatched',
      });
      continue;
    }

    for (const target of resolution.targets) {
      let byBenchmark = buckets.get(target.model.id);
      if (!byBenchmark) {
        byBenchmark = new Map<BenchmarkKey, MatchedAttachment[]>();
        buckets.set(target.model.id, byBenchmark);
      }
      let list = byBenchmark.get(candidate.benchmark);
      if (!list) {
        list = [];
        byBenchmark.set(candidate.benchmark, list);
      }
      list.push({ candidate, alias: resolution.alias });
    }
  }

  // Step 4 & Precedence: effort-tier safety, SWE-bench tie-breaking, provenance emission
  const rows: ExternalBenchmarkRow[] = [];
  const ambiguousEffortTiers: AmbiguousEffortTierDiagnostic[] = [];

  for (const prepared of preparedModels) {
    const byBenchmark = buckets.get(prepared.model.id);
    if (!byBenchmark) continue;

    const row: ExternalBenchmarkRow = {
      model_id: prepared.model.id,
      provenance: {},
      ...(fallbackObservedAt ? { updated_at: fallbackObservedAt } : {}),
    };
    let resolvedMetricCount = 0;

    for (const [benchmark, attachments] of byBenchmark.entries()) {
      const filtered = applyEffortTierRule(attachments, benchmark);
      if (filtered.length === 0) continue;

      if (hasAmbiguousEffortTiers(filtered)) {
        ambiguousEffortTiers.push({
          modelId: prepared.model.id,
          benchmark,
          candidates: filtered.map((c) => ({
            source: c.source,
            rawModelName: c.rawModelName,
            ...(c.effortTier ? { effortTier: c.effortTier } : {}),
            value: c.value,
            observedAt: c.observedAt,
          })),
        });
        continue;
      }

      const sorted = [...filtered].sort((a, b) => compareCandidates(a, b, benchmark));
      const winner = sorted[0];
      const label = winner.effortTier ? `${winner.baseLabel} (${winner.effortTier})` : winner.baseLabel;

      const provenanceEntry: ExternalBenchmarkProvenance = {
        source: winner.source,
        sourceId: winner.sourceId,
        observedAt: winner.observedAt || fallbackObservedAt,
        method: winner.method,
        label,
      };

      row[benchmark] = winner.value;
      row.provenance![benchmark] = provenanceEntry;
      resolvedMetricCount++;
    }

    if (resolvedMetricCount > 0) {
      rows.push(row);
    }
  }

  return {
    rows,
    report: {
      matchedCount: rows.length,
      unmatchedCandidates,
      ambiguousEffortTiers,
      skippedFloatingAliases,
    },
  };
}
