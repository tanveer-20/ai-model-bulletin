/** A benchmark whose published results are collected every night. */
export type ScoreBenchmark = 'index' | 'arena' | 'gpqa' | 'frontierMath' | 'simpleQa' | 'aime' | 'sweBench';

/** One published result of one release, at one test setting. */
export interface ScoreReading {
  benchmark: ScoreBenchmark;
  value: number;
  /** The published uncertainty, where there is one. */
  low?: number;
  high?: number;
  /** The effort or thinking budget it was tested at. Absent when the source does not say. */
  setting?: string;
  /** When it was measured, if the source says. Never the model's release date. */
  measuredAt?: string;
  /** When it was last read, filled in for a reading that has no test date. */
  checkedAt?: string;
}

/** How one benchmark's collection is going. */
export interface FeedState {
  /** The last day its readings were accepted. A failing feed keeps its old date. */
  checkedAt: string;
  /** How many readings were accepted that day. */
  count: number;
  /** A much smaller result, held back until it has repeated. */
  held?: { count: number; runs: number };
}

/** `src/data/scores.json`, written by `scripts/syncScores.ts`. */
export interface ScoreFile {
  feeds: Partial<Record<ScoreBenchmark, FeedState>>;
  /** Readings by OpenRouter id, e.g. `openai/gpt-5.5`. */
  models: Record<string, ScoreReading[]>;
}

export interface BenchmarkInfo {
  id: ScoreBenchmark;
  name: string;
  /** Percentages have a full mark. The index and Arena do not. */
  isPercent: boolean;
  source: 'Epoch AI' | 'LMArena';
  /** The page that shows the results. */
  url: string;
}

/** Every collected benchmark, in the order they are shown. The first two rank releases. */
export const BENCHMARKS: BenchmarkInfo[] = [
  { id: 'index', name: 'Capabilities Index', isPercent: false, source: 'Epoch AI', url: 'https://epoch.ai/eci' },
  {
    id: 'arena',
    name: 'Arena rating',
    isPercent: false,
    source: 'LMArena',
    url: 'https://huggingface.co/datasets/lmarena-ai/leaderboard-dataset',
  },
  {
    id: 'gpqa',
    name: 'GPQA Diamond',
    isPercent: true,
    source: 'Epoch AI',
    url: 'https://epoch.ai/benchmarks/gpqa-diamond',
  },
  {
    id: 'frontierMath',
    name: 'FrontierMath, tiers 1 to 3',
    isPercent: true,
    source: 'Epoch AI',
    url: 'https://epoch.ai/benchmarks/frontiermath-tiers-1-3-v2',
  },
  {
    id: 'simpleQa',
    name: 'SimpleQA Verified',
    isPercent: true,
    source: 'Epoch AI',
    url: 'https://epoch.ai/benchmarks/simple-qa-verified',
  },
  {
    id: 'aime',
    name: 'Mock AIME',
    isPercent: true,
    source: 'Epoch AI',
    url: 'https://epoch.ai/benchmarks/otis-mock-aime-2024-2025',
  },
  {
    id: 'sweBench',
    name: 'SWE-bench Verified',
    isPercent: true,
    source: 'Epoch AI',
    url: 'https://epoch.ai/benchmarks/swe-bench-verified',
  },
];
