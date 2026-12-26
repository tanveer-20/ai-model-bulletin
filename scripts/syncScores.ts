#!/usr/bin/env node
/**
 * FrontierRadar — published scores (CI).
 *
 * Reads Epoch AI's archive and LMArena's leaderboard file, works out which
 * release each result belongs to, and writes `src/data/scores.json`. The
 * rules live in `src/domain/scores`. Results nobody could place are listed in
 * `docs/reports/unplaced-scores.json`.
 *
 *   npm run sync:scores             write the files
 *   npm run sync:scores -- --dry-run   only say what would change
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { parquetReadObjects } from 'hyparquet';
import { compressors } from 'hyparquet-compressors';
import { fetchOpenRouterModels } from '../src/domain/ingest/fetch';
import type { OpenRouterModel } from '../src/domain/ingest/openrouter';
import { sourceIdOf } from '../src/domain/scores/attach';
import { placeResults, type Release, type Unplaced } from '../src/domain/scores/match';
import { CURATED_SOURCE_IDS } from '../src/domain/scores/curatedIds';
import { mergeScores, type FeedResult } from '../src/domain/scores/retain';
import {
  EPOCH_FILES,
  parseArena,
  parseEpochRuns,
  parseIndex,
  type ArenaRow,
  type RawResult,
} from '../src/domain/scores/sources';
import { BENCHMARKS, type ScoreBenchmark, type ScoreFile } from '../src/domain/scores/types';
import type { ModelEntry } from '../src/types/model';
import { extractZipEntries } from './lib/zip';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SCORES_FILE = path.join(ROOT, 'src/data/scores.json');
const REPORT_FILE = path.join(ROOT, 'docs/reports/unplaced-scores.json');
const SNAPSHOT_FILE = path.join(ROOT, 'src/data/liveSyncedCatalog.json');

const EPOCH_URL = 'https://epoch.ai/data/benchmark_data.zip';
const ARENA_URL =
  'https://huggingface.co/api/datasets/lmarena-ai/leaderboard-dataset/parquet/text_style_control/latest/0.parquet';

const asError = (cause: unknown) => (cause instanceof Error ? cause : new Error(String(cause)));

async function download(url: string, attempts = 3): Promise<ArrayBuffer> {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(90_000) });
      if (!response.ok) throw new Error(`answered ${response.status}`);
      return await response.arrayBuffer();
    } catch (cause) {
      if (attempt >= attempts) throw cause;
      await new Promise((resolve) => setTimeout(resolve, attempt * 3_000));
    }
  }
}

type Results = Partial<Record<ScoreBenchmark, RawResult[] | Error>>;

/** Each benchmark on its own, so one bad file does not take the others with it. */
export function readEpochArchive(archive: Buffer): Results {
  const entries = [...extractZipEntries(archive)];
  return Object.fromEntries(
    Object.entries(EPOCH_FILES).map(([benchmark, file]) => {
      try {
        const entry = entries.find(([name]) => name.split('/').pop() === file);
        if (!entry) throw new Error(`${file} is not in the archive`);
        const csv = entry[1].toString('utf8');
        return [benchmark, benchmark === 'index' ? parseIndex(csv) : parseEpochRuns(csv, benchmark as ScoreBenchmark)];
      } catch (cause) {
        return [benchmark, asError(cause)];
      }
    })
  );
}

async function readEpoch(): Promise<Results> {
  try {
    return readEpochArchive(Buffer.from(await download(EPOCH_URL)));
  } catch (cause) {
    return Object.fromEntries(Object.keys(EPOCH_FILES).map((benchmark) => [benchmark, asError(cause)]));
  }
}

async function readArena(): Promise<Results> {
  try {
    const file = await download(ARENA_URL);
    return { arena: parseArena((await parquetReadObjects({ file, compressors })) as unknown as ArenaRow[]) };
  } catch (cause) {
    return { arena: asError(cause) };
  }
}

const withoutRoute = (id: string) => id.replace(/:.*$/, '');

/**
 * Every release the site can show: the snapshot, what the database still
 * holds from earlier, the curated ones, and whatever already has a score. A
 * release does not lose its scores for leaving the snapshot.
 */
async function listReleases(models: OpenRouterModel[], previous: ScoreFile): Promise<Release[]> {
  const shown: Pick<ModelEntry, 'stableId' | 'links' | 'name' | 'releaseDate'>[] = JSON.parse(
    await fs.readFile(SNAPSHOT_FILE, 'utf8')
  );

  const url = process.env.VITE_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (url && key) {
    const supabase = createClient(url, key, { auth: { persistSession: false } });
    const { data, error } = await supabase.from('models').select('name, links, releaseDate');
    if (error) console.warn(`The database could not be read, so only the snapshot is used: ${error.message}`);
    shown.push(...((data ?? []) as typeof shown));
  }

  const listed = new Map(models.map((model) => [withoutRoute(model.id), model]));
  const releases = new Map<string, Release>();
  const add = (rawId: string | undefined, name?: string, releasedAt?: string) => {
    if (!rawId) return;
    const id = withoutRoute(rawId);
    if (releases.has(id)) return;
    const model = listed.get(id);
    releases.set(id, {
      id,
      name: name ?? model?.name,
      releasedAt:
        releasedAt ?? (model?.created ? new Date(model.created * 1000).toISOString().slice(0, 10) : undefined),
      otherNames: [model?.canonical_slug, model?.hugging_face_id].filter((other): other is string => Boolean(other)),
    });
  };
  for (const model of shown) add(sourceIdOf(model), model.name, model.releaseDate);
  for (const id of Object.values(CURATED_SOURCE_IDS)) add(id);
  for (const id of Object.keys(previous.models)) add(id);
  return [...releases.values()];
}

/** One line per release, so a night's changes read as a diff. */
export function writeScores({ feeds, models }: ScoreFile): string {
  const order = BENCHMARKS.map(({ id }) => id);
  const lines = Object.keys(models)
    .sort()
    .map((id) => {
      const readings = [...models[id]].sort(
        (a, b) =>
          order.indexOf(a.benchmark) - order.indexOf(b.benchmark) || (a.setting ?? '').localeCompare(b.setting ?? '')
      );
      return `    ${JSON.stringify(id)}: ${JSON.stringify(readings)}`;
    });
  const states = order.flatMap((id) => (feeds[id] ? [`    "${id}": ${JSON.stringify(feeds[id])}`] : []));
  return `{\n  "feeds": {\n${states.join(',\n')}\n  },\n  "models": {\n${lines.join(',\n')}\n  }\n}\n`;
}

async function readPrevious(): Promise<ScoreFile> {
  try {
    return JSON.parse(await fs.readFile(SCORES_FILE, 'utf8'));
  } catch (cause) {
    if ((cause as NodeJS.ErrnoException).code === 'ENOENT') return { feeds: {}, models: {} };
    throw cause;
  }
}

async function run() {
  const isDryRun = process.argv.includes('--dry-run');
  const previous = await readPrevious();
  const [models, epoch, arena] = await Promise.all([
    fetchOpenRouterModels().catch((cause) => {
      console.warn(`OpenRouter could not be read, so only known names are used: ${asError(cause).message}`);
      return [];
    }),
    readEpoch(),
    readArena(),
  ]);
  const releases = await listReleases(models, previous);

  const results: Results = { ...epoch, ...arena };
  // Placed together: one source can show that two dated versions exist.
  const { models: placed, unplaced } = placeResults(
    Object.values(results).flatMap((result) => (result instanceof Error ? [] : result)),
    releases
  );
  const tonight: Partial<Record<ScoreBenchmark, FeedResult>> = {};
  for (const { id } of BENCHMARKS) {
    const result = results[id];
    if (!result || result instanceof Error) {
      tonight[id] = result ?? new Error('was not fetched');
      continue;
    }
    tonight[id] = Object.fromEntries(
      Object.entries(placed)
        .map(([model, readings]) => [model, readings.filter((reading) => reading.benchmark === id)] as const)
        .filter(([, readings]) => readings.length > 0)
    );
  }

  const { file, warnings } = mergeScores(previous, tonight, new Date());
  for (const warning of warnings) console.log(`::warning title=Scores kept from an earlier night::${warning}`);

  const total = Object.values(file.models).flat().length;
  console.log(`${total} readings for ${Object.keys(file.models).length} of ${releases.length} releases.`);
  for (const { id, name } of BENCHMARKS) {
    const reach = Object.values(file.models).filter((readings) => readings.some((one) => one.benchmark === id)).length;
    console.log(`  ${name}: ${reach} releases, last read ${file.feeds[id]?.checkedAt ?? 'never'}`);
  }
  console.log(`${unplaced.length} results belong to no release here.`);
  if (isDryRun) return;

  await fs.writeFile(SCORES_FILE, writeScores(file), 'utf8');
  await fs.mkdir(path.dirname(REPORT_FILE), { recursive: true });
  await fs.writeFile(REPORT_FILE, writeReport(unplaced), 'utf8');
}

/** The names, once each, by reason. No dates, so it changes only when the names do. */
function writeReport(unplaced: Unplaced[]): string {
  const byReason: Record<string, string[]> = {};
  for (const { name, reason } of unplaced) (byReason[reason] ??= []).push(name);
  return `${JSON.stringify(
    Object.fromEntries(
      Object.keys(byReason)
        .sort()
        .map((reason) => [reason, [...new Set(byReason[reason])].sort()])
    ),
    null,
    2
  )}\n`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  run().catch((cause) => {
    console.error(cause);
    process.exit(1);
  });
}
