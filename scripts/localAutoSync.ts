#!/usr/bin/env node
/**
 * FrontierRadar — catalogue snapshot generator.
 *
 * Writes the committed catalogue snapshot (`src/data/liveSyncedCatalog.json`)
 * that the application reads when the live source is unreachable. The snapshot
 * is built by the same pipeline that builds the live catalogue
 * (`src/domain/ingest`), so it contains only what was actually measured.
 *
 * Usage:
 *   npm run sync                                  # one-shot
 *   npm run sync:watch                            # continuous daemon (15m)
 *   npm run sync -- --interval 30                 # custom cadence
 *   npm run sync -- --dry-run                     # print, do not write
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import * as dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { fetchOpenRouterModels } from '../src/domain/ingest/fetch';
import { buildSnapshot } from '../src/domain/ingest/snapshot';
import { carryReadings } from '../src/domain/catalog/compose';
import type { ExternalBenchmarkRow } from '../src/domain/ingest/benchmarks';
import type { ModelEntry } from '../src/types/model';
import { formatBenchmarkLoadSummary } from './benchmarkSummary';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'liveSyncedCatalog.json');

const args = process.argv.slice(2);
const isWatch = args.includes('--watch');
const isDryRun = args.includes('--dry-run');
const intervalIdx = args.indexOf('--interval');
const intervalMins = intervalIdx !== -1 && args[intervalIdx + 1] ? parseInt(args[intervalIdx + 1], 10) : 15;

dotenv.config({ path: path.join(PROJECT_ROOT, '.env.local') });

/**
 * Measured benchmark values, when credentials are available. Without them the
 * snapshot simply carries no benchmark values, which is honest; it is better
 * than a value nobody published.
 */
async function fetchBenchmarkRows(): Promise<ExternalBenchmarkRow[]> {
  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !key) {
    console.log('  · no Supabase credentials — keeping the benchmark values already in the snapshot');
    return [];
  }

  try {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    // Selects all metric columns along with per-metric `provenance` and `updated_at`.
    const { data, error } = await supabase.from('external_benchmarks').select('*');
    if (error) throw error;
    const rows = (data ?? []) as ExternalBenchmarkRow[];
    console.log(`  ✓ loaded ${formatBenchmarkLoadSummary(rows)}`);
    return rows;
  } catch (err) {
    console.warn('  ! could not read external_benchmarks:', (err as Error).message);
    return [];
  }
}

async function readSnapshot(): Promise<ModelEntry[]> {
  try {
    return JSON.parse(await fs.readFile(OUTPUT_FILE, 'utf-8')) as ModelEntry[];
  } catch {
    return [];
  }
}

async function performSync(): Promise<number> {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`\n[${timestamp}] FrontierRadar catalogue snapshot: reading the live registry...`);

  let models;
  try {
    models = await fetchOpenRouterModels();
  } catch (err) {
    console.error('  ✗ could not reach the source:', (err as Error).message);
    console.error('  ✗ the existing snapshot was left untouched');
    return 0;
  }

  console.log(`  ✓ received ${models.length} endpoints`);

  const benchmarkRows = await fetchBenchmarkRows();
  const now = new Date();
  // Run without credentials, this reads no scores. The published ones already
  // in the snapshot are kept rather than erased.
  const previous = new Map((await readSnapshot()).map((entry) => [entry.stableId ?? entry.id, entry]));
  const snapshot = buildSnapshot({ models, benchmarkRows, now }).map((entry) => {
    const before = previous.get(entry.stableId ?? entry.id);
    return before ? carryReadings(entry, before) : entry;
  });

  if (snapshot.length === 0) {
    console.error('  ✗ the snapshot would be empty — refusing to write it');
    return 0;
  }

  const withBenchmarks = snapshot.filter((entry) =>
    Object.values(entry.benchmarks).some((value) => value !== undefined)
  ).length;
  console.log(`  ✓ ${snapshot.length} releases indexed (${withBenchmarks} with measured benchmarks)`);

  if (isDryRun) {
    console.log('  · dry run — nothing written');
    return snapshot.length;
  }

  await fs.writeFile(OUTPUT_FILE, JSON.stringify(snapshot, null, 2), 'utf-8');
  console.log(`  ✓ snapshot written to ${path.relative(PROJECT_ROOT, OUTPUT_FILE)}`);
  snapshot.slice(0, 3).forEach((entry, index) => {
    console.log(`    ${index + 1}. ${entry.name} (${entry.creator}) — ${entry.releaseDateFormatted}`);
  });

  return snapshot.length;
}

async function main() {
  console.log('=======================================================');
  console.log(' FrontierRadar catalogue snapshot generator');
  console.log(` Mode: ${isWatch ? `continuous (every ${intervalMins}m)` : 'one-shot'}${isDryRun ? ' · dry run' : ''}`);
  console.log('=======================================================');

  await performSync();

  if (isWatch) {
    console.log(`\nDaemon active. Next check in ${intervalMins} minutes... (Ctrl+C to stop)`);
    setInterval(
      async () => {
        await performSync();
        console.log(`Next check in ${intervalMins} minutes...`);
      },
      intervalMins * 60 * 1000
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
