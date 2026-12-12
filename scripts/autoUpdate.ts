/**
 * FrontierRadar — catalogue writer (CI).
 *
 * Reads the live registry, works out what is genuinely new, writes the
 * catalogue to Supabase and refreshes the committed snapshot. The rules live
 * in `src/domain/ingest`, shared with the browser and the local script, so
 * there is exactly one implementation of "what is worth cataloguing".
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { fetchOpenRouterModels } from '../src/domain/ingest/fetch';
import { ingestOpenRouter } from '../src/domain/ingest';
import { buildSnapshot } from '../src/domain/ingest/snapshot';
import { legacyIdFor, toLegacyModel } from '../src/domain/catalog/legacy';
import type { ExternalBenchmarkRow } from '../src/domain/ingest/benchmarks';
import type { ModelEntry } from '../src/types/model';
import { formatBenchmarkLoadSummary } from './benchmarkSummary';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'liveSyncedCatalog.json');

const supabaseUrl = process.env.VITE_SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!supabaseUrl || !supabaseServiceKey) {
  throw new Error(
    'Missing Supabase environment variables (URL or SERVICE_ROLE_KEY). Make sure they are set in GitHub Secrets.'
  );
}

const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: { persistSession: false },
});

/**
 * The database stores the legacy shape, which has no `stableId`, `origin`, or
 * `isUserAdded` column.
 */
function toDatabaseRow(model: ModelEntry) {
  const { stableId: _stableId, origin: _origin, isUserAdded: _isUserAdded, ...row } = model;
  return row;
}

async function readBenchmarkRows(): Promise<ExternalBenchmarkRow[]> {
  // Selects all metric columns along with per-metric `provenance` and `updated_at`.
  const { data, error } = await supabase.from('external_benchmarks').select('*');
  if (error) throw error;
  return (data ?? []) as ExternalBenchmarkRow[];
}

async function runAutoUpdate() {
  console.log('Starting catalogue update...');

  const models = await fetchOpenRouterModels();
  console.log(`Fetched ${models.length} endpoints from the source.`);

  const benchmarkRows = await readBenchmarkRows();
  console.log(`Loaded ${formatBenchmarkLoadSummary(benchmarkRows)}.`);
  const now = new Date();

  // The database stores legacy ids; map them back onto stable identities so
  // the diff knows what it has already seen.
  const legacyToStable = new Map(models.map((model) => [legacyIdFor(model.id), `openrouter:${model.id}`]));

  const { data: existingRows, error: existingError } = await supabase.from('models').select('id');
  if (existingError) throw existingError;

  const known = new Set<string>();
  for (const row of existingRows ?? []) {
    const stable = legacyToStable.get(row.id);
    if (stable) known.add(stable);
  }

  const result = ingestOpenRouter({
    models,
    benchmarkRows,
    existingIds: known,
    now,
  });

  const entries = [...result.newEntries, ...result.updatedEntries].map((entry) => toLegacyModel(entry, now));

  if (entries.length > 0) {
    const rows = entries.map(toDatabaseRow);
    const { error: insertError } = await supabase.from('models').upsert(rows);
    if (insertError) {
      console.error('Failed to write the catalogue:', insertError);
      process.exitCode = 1;
    } else {
      console.log(`Wrote ${rows.length} releases to the catalogue (${result.newCount} new).`);
    }
  } else {
    console.log('No releases to write.');
  }

  // Refresh the committed snapshot so the offline catalogue matches the
  // live one, including any measured benchmarks.
  const snapshot = buildSnapshot({ models, benchmarkRows, now });
  if (snapshot.length > 0) {
    await fs.writeFile(OUTPUT_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
    console.log(`Refreshed the committed snapshot (${snapshot.length} releases).`);
  }
}

runAutoUpdate().catch((err) => {
  console.error(err);
  process.exit(1);
});
