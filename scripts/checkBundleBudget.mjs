/**
 * The bundle budget.
 *
 * A reader waits for the entry chunk and everything it pulls in statically.
 * That is the "initial" payload, and it is the only part of the bundle whose
 * size decides how quickly the application appears. The rest of the chunks
 * are fetched when the reader goes somewhere, which is fine.
 *
 * The budget is 200 kB gzipped for the initial payload. The check fails the
 * build when the initial payload grows past it, and prints every chunk so
 * the weight can be seen rather than guessed at.
 *
 * Run it with `npm run bundle:budget` after `npm run build`.
 */

import { existsSync, readFileSync, statSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The initial payload may not exceed this many bytes, gzipped. */
const BUDGET_BYTES = 200 * 1024;

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const dist = join(root, 'dist');
const manifestPath = join(dist, '.vite', 'manifest.json');

/**
 * @typedef {object} ManifestEntry
 * @property {string} file
 * @property {string | undefined} name
 * @property {boolean | undefined} isEntry
 * @property {boolean | undefined} isDynamicEntry
 * @property {string[]} imports
 * @property {string[]} dynamicImports
 * @property {string[]} css
 */

/** @type {Record<string, ManifestEntry>} */
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));

/** @param {string} file */
function gzipSize(file) {
  const path = join(dist, file);
  if (!existsSync(path)) return 0;
  return gzipSync(readFileSync(path)).length;
}

/** @param {string} file */
function rawSize(file) {
  const path = join(dist, file);
  if (!existsSync(path)) return 0;
  return statSync(path).size;
}

/**
 * The chunks a reader waits for: the entry, and everything the entry pulls
 * in statically. Dynamic imports are not included — those are fetched later,
 * on purpose.
 *
 * @param {string} key
 * @param {Set<string>} seen
 * @returns {Set<string>}
 */
function initialClosure(key, seen = new Set()) {
  if (seen.has(key)) return seen;
  seen.add(key);

  const entry = manifest[key];
  if (!entry) return seen;

  for (const imported of entry.imports ?? []) {
    initialClosure(imported, seen);
  }
  return seen;
}

/**
 * @param {number} bytes
 * @returns {string}
 */
function kB(bytes) {
  return (bytes / 1024).toFixed(1).padStart(8) + ' kB';
}

const entryKey = Object.keys(manifest).find((key) => manifest[key].isEntry);
if (!entryKey) {
  console.error('No entry chunk in the manifest. Did the build run?');
  process.exit(1);
}

const initial = initialClosure(entryKey);

/** Every chunk in the build, with its sizes. */
const chunks = Object.entries(manifest).map(([key, entry]) => {
  const cssFiles = entry.css ?? [];
  return {
    key,
    file: entry.file,
    gzip: gzipSize(entry.file) + cssFiles.reduce((total, css) => total + gzipSize(css), 0),
    raw: rawSize(entry.file) + cssFiles.reduce((total, css) => total + rawSize(css), 0),
    initial: initial.has(key)
  };
});

chunks.sort((a, b) => b.gzip - a.gzip);


console.log('Bundle');
console.log('─'.repeat(72));
console.log(`${'gzip'.padEnd(12)}${'raw'.padEnd(12)}${'first load'.padEnd(12)}chunk`);
for (const chunk of chunks) {
  console.log(
    `${kB(chunk.gzip)}  ${kB(chunk.raw)}  ${(chunk.initial ? 'yes' : '—').padEnd(12)}${chunk.file}`
  );
}

const initialBytes = chunks
  .filter((chunk) => chunk.initial)
  .reduce((total, chunk) => total + chunk.gzip, 0);

console.log('─'.repeat(72));
console.log(`Initial payload: ${(initialBytes / 1024).toFixed(1)} kB gzipped`);
console.log(`Budget:          ${(BUDGET_BYTES / 1024).toFixed(0)} kB gzipped`);

if (initialBytes > BUDGET_BYTES) {
  console.error(
    `\nOver budget by ${((initialBytes - BUDGET_BYTES) / 1024).toFixed(1)} kB. ` +
      'Move something the reader does not arrive on into a lazy import.'
  );
  process.exit(1);
}

console.log('\nWithin budget.');
