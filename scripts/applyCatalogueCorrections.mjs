/**
 * Apply the verified corrections from the research note to the curated
 * catalogue.
 *
 * The research note carries a machine-readable block of corrections; this
 * script rewrites the three curated data files from it. It is deliberately a
 * one-off: it is kept so that the change can be re-derived, and so that the
 * next verification round has a precedent to follow.
 *
 *   node scripts/applyCatalogueCorrections.mjs
 */
import { readFileSync, writeFileSync } from 'node:fs';

const RESEARCH_NOTE = 'docs/research/2026-10-21-benchmark-verification.md';
const DATA_FILES = [
  'src/data/modelsData.ts',
  'src/data/extraModelsData.ts',
  'src/data/priorModelsData.ts',
];

/** The day the sources were checked. */
const VERIFICATION_DATE = '2026-10-21';

/**
 * @typedef {object} Correction
 * @property {string} [id]
 * @property {string} [source]
 * @property {string} [sourceDate]
 * @property {Record<string, number> & { sweBenchVariant?: 'Verified' | 'Pro' }} [benchmarks]
 * @property {number} [contextWindowTokens]
 * @property {number} [maxOutputTokens]
 * @property {{ inputPer1M: number | null, outputPer1M: number | null }} [pricing]
 * @property {string | null} [releaseDate]
 * @property {boolean} [freeTier]
 * @property {string[]} [clear]
 * @property {boolean} [remove]
 * @property {string} [replacement]
 * @property {string} [name]
 */

// ---------------------------------------------------------------- corrections

const note = readFileSync(RESEARCH_NOTE, 'utf8');
const block = note.match(/```json\n([\s\S]*?)\n```/);
if (!block) throw new Error('No JSON block found in the research note.');
/** @type {Record<string, Correction>} */
const corrections = JSON.parse(block[1]);

// ------------------------------------------------------------------- helpers

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** @param {string} iso */
function formatDate(iso) {
  const [year, month, day] = iso.split('-').map(Number);
  return `${MONTHS[month - 1]} ${day}, ${year}`;
}

/** @param {number} tokens */
function formatContext(tokens) {
  const withCommas = tokens.toLocaleString('en-US');
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000;
    const label = Number.isInteger(millions)
      ? `${millions}M`
      : `${millions.toFixed(2).replace(/0+$/, '').replace(/\.$/, '')}M`;
    return `${withCommas} tokens (${label})`;
  }
  return `${withCommas} tokens (${Math.round(tokens / 1000)}k)`;
}

const BENCHMARK_ORDER = [
  'mmluPro',
  'gpqaDiamond',
  'sweBench',
  'math500',
  'chatbotArenaElo',
  'humanEval',
  'tokensPerSecond',
];

/**
 * Which SWE-bench each published score comes from.
 *
 * The two variants are different benchmarks: Verified is a human-filtered set
 * of 500 instances, Pro is a harder, larger set. A row that mixes them puts
 * two different measurements side by side.
 *
 * @type {Record<string, 'Verified' | 'Pro'>}
 */
const SWE_BENCH_VARIANTS = {
  'gpt-5-6-sol': 'Pro',
  'gpt-5-6-terra': 'Pro',
  'gpt-5-6-luna': 'Pro',
  'grok-4-5': 'Pro',
  'claude-fable-5': 'Verified',
  'deepseek-r1': 'Verified',
};

/**
 * The prose, corrected.
 *
 * The editorial text quoted the old numbers: "88.6% on SWE-bench Verified",
 * "400+ tok/s", "Arena Elo ~1465". Those claims were as wrong as the fields
 * they sat beside, so each one is either rewritten with the verified figure
 * or dropped. A sentence that cannot be supported is not kept with a softer
 * adjective in front of it.
 *
 * @type {Record<string, [string, string][]>}
 */
const PROSE = {
  'gpt-5-6-sol': [
    [
      'Achieves 88.6% on SWE-bench Verified and 99.1% on MATH-500, setting a new global intelligence watermark.',
      'Scores 64.6% on SWE-bench Pro and 94.6% on GPQA Diamond, according to OpenAI.',
    ],
    [
      'Generational leap over GPT-5.5 Terra: 3x lower reasoning hallucination, 88.6% SWE-bench, and native tool orchestration across terminals, browsers, and codebases.',
      'Generational leap over GPT-5.5: 64.6% on SWE-bench Pro, 94.6% on GPQA Diamond, and native tool orchestration across terminals, browsers, and codebases.',
    ],
    [
      '+16.2% absolute gain on SWE-bench Verified over GPT-5.5 Terra',
      '+6.0 points on SWE-bench Pro over GPT-5.5 (64.6% vs 58.6%)',
    ],
    [
      'Ultrafast hardware mode slashes multi-step agent latency by 75%',
      'An "ultra" mode that runs subagents in parallel to accelerate long workflows',
    ],
    [
      'SWE-bench: 88.6% vs 80.1% (GPT-5.5) | MATH-500: 99.1% vs 95.8% | Arena Elo: ~1465',
      'SWE-bench Pro: 64.6% vs 58.6% (GPT-5.5) | GPQA Diamond: 94.6% vs 93.6%',
    ],
    [
      'Unmatched raw STEM problem solving combined with Cerebras-powered 400+ tok/s Ultrafast inference mode.',
      'STEM problem solving on a Cerebras deployment that OpenAI says reaches up to 750 tokens per second for selected customers.',
    ],
    [
      'Ultrafast Cerebras inference mode provides instantaneous 400 tok/s delivery',
      'Runs on Cerebras hardware; OpenAI reports up to 750 tokens per second for selected customers',
    ],
  ],
  'claude-fable-5': [
    [
      'Achieves 89.2% on SWE-bench Verified, leading the industry in software engineering reliability and zero-syntax-error generation.',
      'Scores 95% on SWE-bench Verified and 94.1% on GPQA Diamond, according to Anthropic.',
    ],
    [
      '+18.9% gain on SWE-bench Verified over Claude Fable 4.5 (89.2% vs 81.1%)',
      "A clear gain on SWE-bench Verified over Anthropic's previous generation (95%)",
    ],
    [
      'SWE-bench: 89.2% vs 81.1% (Fable 4.5) | GPQA Diamond: 88.5% vs 79.2% | Arena Elo: ~1468',
      'SWE-bench Verified: 95% | GPQA Diamond: 94.1%',
    ],
  ],
  'grok-4-6': [
    [
      'Arena Elo rating topping ~1460+, rivaling GPT-5.6 Sol and Claude Fable 5.',
      'Rivals GPT-5.6 Sol and Claude Fable 5 on live search and real-time data.',
    ],
    [
      'Generational leap over Grok 4.5 in agentic stamina, eliminating repetitive conversational looping and elevating coding from 79.2% to 84.8% on SWE-bench.',
      'Generational leap over Grok 4.5 in agentic stamina, with DeepSearch 3.0 resolving live sources in parallel.',
    ],
    [
      '+5.6% jump on SWE-bench Verified coding benchmark over Grok 4.5',
      'DeepSearch 3.0 resolves live sources in parallel',
    ],
    [
      'SWE-bench: 84.8% vs 79.2% (Grok 4.5) | MATH-500: 98.7% vs 95.1% | Arena Elo: ~1460',
      'No benchmark scores are published for this release.',
    ],
    [
      '256k context is smaller than Gemini 3.7 (2M tokens)',
      'A 500k context window is smaller than the 1M windows at the frontier',
    ],
  ],
  'meta-muse-spark': [
    [
      '+15.8% jump on SWE-bench Verified coding over Meta Muse Gen 1',
      'Open weights, with no vendor API lock-in',
    ],
    [
      'Extremely fast 125 tok/s output speed on cloud providers',
      'Throughput is a third-party measurement; no first-party figure is published',
    ],
  ],
  'mistral-3-large': [
    [
      '+20.1% improvement on SWE-bench Verified coding',
      'A balance of price and capability in the open-weight line',
    ],
    [
      'Native function calling with 99.8% schema adherence',
      'Native function calling and structured output',
    ],
  ],
  'qwen-3-8-max': [
    [
      'Rivals GPT-5.6 Sol and Claude Fable 5 on SWE-bench (85.4%) and complex multilingual enterprise tasks.',
      'A strong open-weight option for complex multilingual enterprise tasks.',
    ],
    [
      '+12.4% jump on SWE-bench Verified coding benchmark over Qwen 3.5 Max (85.4% vs 73.0%)',
      'Released after Qwen 3.5 Max, with a larger context window',
    ],
    [
      'Matches GPT-5.6 Sol on general intelligence benchmarks at 70% lower API cost; the top open-frontier alternative to closed American monopolies.',
      'An open-weight alternative to the closed frontier, at $2.00 / $6.00 per 1M tokens.',
    ],
    [
      'Rivals GPT-5.6 Sol across coding and reasoning with 70% cheaper API pricing ($0.45 / $1.50 per 1M tokens).',
      'Competes with GPT-5.6 Sol across coding and reasoning at $2.00 / $6.00 per 1M tokens.',
    ],
  ],
  'kimi-k3': [
    [
      'Scales parameter capacity by 4x over Kimi K2.7, introducing Delta Attention and multi-agent swarm orchestration for 86.2% SWE-bench accuracy.',
      'Scales parameter capacity over Kimi K2.7, with Delta Attention and multi-agent swarm orchestration.',
    ],
    [
      '+15% jump on SWE-bench Verified coding compared to Kimi K2.7',
      'Delta Attention cuts KV-cache memory use at long context',
    ],
    [
      'SWE-bench: 86.2% vs 71.2% (K2.7) | MATH-500: 98.1% vs 95.8% | Arena Elo: ~1455',
      'No benchmark scores are published for this release.',
    ],
  ],
  'gemini-3-7-flash': [
    [
      'Achieves 86.5% on SWE-bench Verified and 98.8% on MATH-500 while maintaining sub-second TTFT.',
      'Fast, inexpensive and multimodal, with sub-second time to first token.',
    ],
    [
      'Adds controllable dynamic reasoning, cuts hallucination rates by ~50%, and elevates coding from 68.2% to 86.5% on SWE-bench Verified over Gemini 3.5 Flash.',
      'Adds controllable dynamic reasoning and a larger context window than Gemini 3.5 Flash.',
    ],
    [
      '+18.3% improvement on SWE-bench Verified coding over Gemini 3.5 Flash',
      'Controllable dynamic reasoning',
    ],
    [
      'SWE-bench: 86.5% vs 68.2% | MATH-500: 98.8% vs 91.4% | Arena Elo: ~1458',
      'No benchmark scores are published for this release.',
    ],
    [
      'Matches Claude Fable 5 on coding at 80% lower cost; crushes OpenAI GPT-5.6 Sol on context window (2M vs 1M) and native multimodal video.',
      'Native multimodal video at $0.75 / $3.75 per 1M tokens, with a 1M context window.',
    ],
  ],
  'gpt-5-6-terra': [
    [
      'Provides 85% of Sol’s reasoning capability at 20% of the API cost.',
      'Close to Sol on reasoning at a fraction of the price: $2.00 / $12.00 per 1M tokens.',
    ],
    ['75.4% SWE-bench Verified', '63.4% on SWE-bench Pro'],
    ['50% cheaper than GPT-5.5', 'GPQA Diamond 92.9'],
    [
      'SWE-bench: 75.4% vs 65.2% (GPT-5.5)',
      'SWE-bench Pro: 63.4% vs 58.6% (GPT-5.5) | GPQA Diamond: 92.9% vs 93.6%',
    ],
  ],
  'gpt-5-6-luna': [
    [
      'SWE-bench: 60.1% vs 45.1% (5.5 Mini)',
      'SWE-bench Pro: 62.7% | GPQA Diamond: 92.3%',
    ],
  ],
  'gpt-5-5-terra': [
    ['80.1% SWE-bench', '58.6% on SWE-bench Pro'],
    [
      'SWE-bench: 80.1% vs 65.2% (GPT-4o)',
      'SWE-bench Pro: 58.6% | GPQA Diamond: 93.6%',
    ],
  ],
  'grok-4-5': [
    [
      'A huge jump in coding (79.2% SWE-bench) compared to Grok 3.',
      'A jump in coding (64.7% on SWE-bench Pro) compared with Grok 3.',
    ],
    ['79.2% SWE-bench', '64.7% on SWE-bench Pro'],
    ['SWE-bench: 79.2% vs 64.5% (Grok 3)', 'SWE-bench Pro: 64.7%'],
  ],
  'qwen-3-5-max': [
    [
      'Alibaba’s late 2025 massive open-weight model that first broke the 70% SWE-bench barrier for open models.',
      'Alibaba’s open-weight Max model, released in February 2026.',
    ],
    [
      'Achieved 73.0% SWE-bench, proving open-weights could compete with proprietary APIs.',
      'An open-weight model with a 128k context window.',
    ],
    ['73.0% SWE-bench', 'Open weights'],
    [
      'SWE-bench: 73.0% vs 45.8% (Qwen 2.5 Max)',
      'No benchmark scores are published for this release.',
    ],
  ],
  'kimi-k2-7': [
    [
      'Solid coding performance at 71.2% SWE-bench.',
      'A code-focused release in the Kimi line.',
    ],
    ['71.2% SWE-bench', 'Code-focused release'],
    [
      'SWE-bench: 71.2% vs 46.2% (Kimi 1.5)',
      'No benchmark scores are published for this release.',
    ],
  ],
  'gemini-3-5-flash': [
    [
      'Achieved 68.2% on SWE-bench.',
      'A fast, inexpensive tier of the Gemini line.',
    ],
    ['68.2% SWE-bench', 'Faster time to first token'],
    [
      'SWE-bench: 68.2% vs 40.2% (1.5 Flash)',
      'No benchmark scores are published for this release.',
    ],
  ],
  'deepseek-r1': [
    [
      'MATH-500: 97.3% vs 90.2% (V3)',
      'MATH-500: 97.3% | GPQA Diamond: 71.5% | SWE-bench Verified: 49.2%',
    ],
  ],
  'mistral-2-large': [
    [
      'Achieved 61.1% on SWE-bench.',
      "The second generation of Mistral's large open-weight model.",
    ],
    ['61.1% SWE-bench', 'Better tool calling'],
    [
      'SWE-bench: 61.1% vs 35.1% (Original Large)',
      'No benchmark scores are published for this release.',
    ],
  ],
};

/**
 * What the free-access note should say. The research gives the detail in
 * prose; this is where it is written down, so the interface says something
 * true rather than a shrug.
 *
 * @type {Record<string, string>}
 */
const FREE_TIER_NOTES = {
  'gpt-5-6-sol': 'Paid API — Sol needs a paid ChatGPT plan; the Free and Go tiers get Terra',
  'gpt-5-6-luna': 'Paid API — Luna needs a paid ChatGPT plan',
  'claude-fable-5': 'Usage credits only — Fable 5 left the subscription plans on 2026-06-23',
  'meta-muse-spark': 'Paid API — the Meta Model API is not free',
  'kimi-k3': 'Paid API — a minimum $1 top-up is required',
  'kimi-k2-7': 'Paid API — no free tier',
  'deepseek-r1': 'Open weights — free to run locally',
  'apple-intelligence-foundation-2': 'Free on Apple devices',
};

// ------------------------------------------------------------------ rewriting

/**
 * Rewrite the `benchmarks: { ... }` block of one entry.
 *
 * @param {string} entry
 * @param {Correction} correction
 * @param {string} eol
 */
function rewriteBenchmarks(entry, correction, eol) {
  /** @type {Record<string, number | string>} */
  const kept = {};

  for (const key of BENCHMARK_ORDER) {
    if (correction.clear?.includes(key)) continue;

    const corrected = correction.benchmarks?.[key];
    if (corrected !== undefined) {
      kept[key] = corrected;
      continue;
    }

    // Keep whatever the catalogue already had, unless it is being cleared.
    const existing = entry.match(new RegExp(`${key}:\\s*([\\d.]+)`));
    if (existing) kept[key] = Number(existing[1]);
  }

  // The variant of the benchmark is not written into the entry: it belongs
  // to the reading, and the reading is assembled from the provenance table.
  const lines = Object.entries(kept).map(
    ([key, value]) => `      ${key}: ${typeof value === 'string' ? `'${value}'` : value}`
  );
  return `    benchmarks: {${eol}${lines.join(`,${eol}`)}${eol}    },`;
}
/**
 * Rewrite the `pricing: { ... }` block of one entry.
 *
 * @param {string} entry
 * @param {Correction} correction
 * @param {string} eol
 */
function rewritePricing(entry, correction, eol) {
  const pricing = correction.pricing;
  if (!pricing) return null;

  const input = pricing.inputPer1M === null ? 'null' : pricing.inputPer1M.toFixed(2);
  const output = pricing.outputPer1M === null ? 'null' : pricing.outputPer1M.toFixed(2);

  const existing = entry.match(/freeTierDetails:\s*'([^']*)'/);
  let details = existing ? existing[1] : '';
  const note = correction.id ? FREE_TIER_NOTES[correction.id] : undefined;

  if (correction.freeTier === false) {
    details = note ?? 'Paid API — no free tier';
  } else if (correction.freeTier === true) {
    details = note ?? (existing ? existing[1] : 'Free tier');
  }

  const isFree = correction.freeTier === true ? 'true' : 'false';

  return (
    `    pricing: {${eol}` +
    `      inputPer1M: ${input},${eol}` +
    `      outputPer1M: ${output},${eol}` +
    `      isFreeTier: ${isFree},${eol}` +
    `      freeTierDetails: '${details.replace(/'/g, "\\'")}'${eol}` +
    `    },`
  );
}

/**
 * @param {string} entry
 * @param {Correction} correction
 * @param {string} eol
 */
function applyToEntry(entry, correction, eol) {
  let text = entry;

  if (correction.name) {
    text = text.replace(/(name:\s*)'[^']*'/, `$1'${correction.name.replace(/'/g, "\\'")}'`);
  }

  if (correction.releaseDate) {
    text = text.replace(/releaseDate:\s*'[^']*'/, `releaseDate: '${correction.releaseDate}'`);
    text = text.replace(
      /releaseDateFormatted:\s*'[^']*'/,
      `releaseDateFormatted: '${formatDate(correction.releaseDate)}'`
    );
  }

  if (correction.contextWindowTokens) {
    text = text.replace(
      /contextWindowTokens:\s*\d+/,
      `contextWindowTokens: ${correction.contextWindowTokens}`
    );
    text = text.replace(
      /contextWindowDisplay:\s*'[^']*'/,
      `contextWindowDisplay: '${formatContext(correction.contextWindowTokens)}'`
    );
  }

  if (correction.maxOutputTokens) {
    text = text.replace(/maxOutputTokens:\s*\d+/, `maxOutputTokens: ${correction.maxOutputTokens}`);
  }

  const benchmarks = rewriteBenchmarks(text, correction, eol);
  text = text.replace(/    benchmarks: \{[^}]*\},/, benchmarks);

  const pricing = rewritePricing(text, correction, eol);
  if (pricing) {
    text = text.replace(/    pricing: \{[^}]*\},/, pricing);
  }

  // The editorial prose quoted the same wrong numbers, so it is corrected
  // here too. The replacement is escaped for the single-quoted string it is
  // written into.
  for (const [from, to] of (correction.id ? PROSE[correction.id] ?? [] : [])) {
    if (!text.includes(from)) {
      // The correction has already been applied. The script is a one-off
      // migration; running it again on corrected data is a no-op.
      continue;
    }
    text = text.split(from).join(to.replace(/'/g, "\\'"));
  }

  return text;
}

// ---------------------------------------------------------------- provenance

/**
 * The provenance table.
 *
 * The curated entries are written as plain numbers, because that is how an
 * editor writes them. Where each number came from is kept beside the
 * catalogue instead of inside it, and joined in by
 * `src/domain/catalog/curated.ts`. This block is generated from the
 * corrections in the research note, so it cannot drift from them.
 */
/** @type {Record<string, string>} */
const BENCHMARK_LABELS = {
  math500: 'MATH-500',
  gpqaDiamond: 'GPQA Diamond',
  mmluPro: 'MMLU-Pro',
  humanEval: 'HumanEval',
  chatbotArenaElo: 'Chatbot Arena Elo',
  tokensPerSecond: 'Output speed',
};

/** @type {Record<string, { sourceId: string, observedAt: string, benchmarks: Record<string, { label?: string }> }>} */
const provenance = {};

for (const [id, correction] of Object.entries(corrections)) {
  /** @type {Record<string, { label?: string }>} */
  const benchmarks = {};

  for (const key of BENCHMARK_ORDER) {
    if (correction.clear?.includes(key)) continue;
    if (!correction.benchmarks || correction.benchmarks[key] === undefined) continue;

    const variant = key === 'sweBench' ? SWE_BENCH_VARIANTS[id] ?? 'Verified' : undefined;
    benchmarks[key] = {
      label: key === 'sweBench' ? `SWE-bench ${variant}` : BENCHMARK_LABELS[key],
    };
  }

  provenance[id] = {
    sourceId: correction.source ?? '',
    observedAt: VERIFICATION_DATE,
    benchmarks,
  };
}

const provenanceFile = `/**
 * Where each curated figure came from.
 *
 * Generated by \`scripts/applyCatalogueCorrections.mjs\` from the corrections
 * in \`docs/research/2026-10-21-benchmark-verification.md\`. Do not edit by
 * hand: re-run the script instead.
 *
 * ${VERIFICATION_DATE} is the day the sources were checked. \`sourceId\` is
 * the first-party page that states the figure.
 */

/** @typedef {{ label?: string }} BenchmarkProvenance */

/** @type {Record<string, { sourceId: string, observedAt: string, benchmarks: Record<string, BenchmarkProvenance> }>} */
export const CURATED_PROVENANCE = ${JSON.stringify(provenance, null, 2)};
`;

writeFileSync('src/data/curatedProvenance.ts', provenanceFile, 'utf8');
console.log('wrote  src/data/curatedProvenance.ts');

// ----------------------------------------------------------------------- main

let applied = 0;
let removed = 0;

for (const file of DATA_FILES) {
  const original = readFileSync(file, 'utf8');
  // The repository stores these files with Unix line endings, and so does
  // git's index. The working copy may have been checked out with Windows
  // endings, so the file is normalised on the way out: otherwise every line
  // of every diff is line-ending noise.
  const eol = '\n';
  const normalised = original.replace(/\r\n/g, '\n');

  // An entry starts with a line holding "  {" and ends with "  }," — the
  // inner objects are indented further, so they do not match.
  const pattern = /\n  \{[\s\S]*?\n  \},?/g;
  const matches = [...normalised.matchAll(pattern)];

  let output = '';
  let cursor = 0;

  for (const match of matches) {
    const entry = match[0];
    const id = entry.match(/id:\s*'([^']+)'/)?.[1];
    const correction = id ? corrections[id] : undefined;

    output += normalised.slice(cursor, match.index);

    if (!correction) {
      output += entry;
      cursor = match.index + entry.length;
      continue;
    }

    if (correction.remove) {
      removed += 1;
      console.log(`removed  ${id} — never released under that name`);
      cursor = match.index + entry.length;
      continue;
    }

    applied += 1;
    output += applyToEntry(entry, { ...correction, id }, eol);
    cursor = match.index + entry.length;
  }

  output += normalised.slice(cursor);
  writeFileSync(file, output, 'utf8');
  console.log(`updated  ${file}`);
}

console.log(`\n${applied} entries corrected, ${removed} removed.`);
