import type { ScoreReading } from '../domain/scores/types';
import type { BenchmarkKey, Measurement } from '../domain/types';

export type ModelCategory = 'frontier' | 'reasoning' | 'open-weight' | 'coding' | 'multimodal' | 'ultra-fast';

/**
 * A release as the editorial team wrote it.
 *
 * The curated catalogue is written by hand, and it is written as plain
 * numbers: `sweBench: 64.6`. Where each of those numbers came from is kept
 * beside the catalogue rather than inside it — in `data/curatedProvenance.ts`
 * — so that the entries stay readable and the sources stay in one place.
 * `withCuratedProvenance` joins the two.
 */
export interface CuratedModel extends Omit<ModelEntry, 'benchmarks'> {
  benchmarks: Partial<Record<BenchmarkKey, number>>;
}

export interface ModelPricing {
  /**
   * USD per 1M input tokens. `null` means no price is published for this
   * release — not that it is free. A retired model with no price left is
   * unknown, and unknown is not zero.
   */
  inputPer1M: number | null;
  /** USD per 1M output tokens. `null` means no price is published. */
  outputPer1M: number | null;
  isFreeTier: boolean;
  freeTierDetails: string;
}

export interface ModelBenchmarks {
  mmluPro?: Measurement; // 0-100
  gpqaDiamond?: Measurement; // 0-100
  sweBench?: Measurement; // 0-100
  math500?: Measurement; // 0-100
  chatbotArenaElo?: Measurement; // Elo score e.g. 1380
  humanEval?: Measurement; // 0-100
  tokensPerSecond?: Measurement; // Output speed estimate
}

export interface ModelEntry {
  id: string;
  /**
   * Durable identity of the release, e.g. `openrouter:meta/muse-wonder`.
   * Falls back to `id` for entries that predate it.
   */
  stableId?: string;
  /**
   * Whether this reading came from the source in this session (`live`) or
   * from a cache (`cached`). It is deliberately *not* part of the identity:
   * the same release is the same release whether it was just fetched or
   * restored from disk an hour ago.
   */
  origin?: 'live' | 'cached';
  name: string;
  creator: string; // Google, Anthropic, OpenAI, DeepSeek, xAI, Alibaba, Meta, Mistral, Moonshot, Microsoft
  creatorLogoColor: string;
  version: string;
  releaseDate: string; // ISO date string e.g. "2025-02-24"
  releaseDateFormatted: string; // Human readable e.g. "Feb 2025"
  predecessor: string; // e.g. "Gemini 2.0 Flash"
  badge: string; // e.g. "Hybrid Reasoning", "Open SOTA", "Colossus Beast"
  isNew?: boolean;
  isTrending?: boolean;
  categories: ModelCategory[];
  
  headline: string; // 1-line impact statement
  summaryPoints: string[]; // 3-4 bullet executive summary
  
  // The core user questions:
  beatsPredecessor: {
    highlight: string;
    keyGains: string[];
    benchmarkDelta: string;
  };
  
  competesWithFrontier: {
    stance: string; // "Beats Claude 3.5 on speed & cost; matches o3-mini in coding"
    vsAnthropic: string; // Direct breakdown vs Claude 3.7 / 3.5 Sonnet
    vsOpenAI: string; // Direct breakdown vs GPT-4o / o1 / o3-mini
    keyDifferentiator: string;
  };
  
  specs: {
    parameters: string; // e.g. "671B MoE (37B active)"
    architecture: string; // e.g. "Hybrid MoE with Dynamic Thinking"
    contextWindowTokens: number;
    contextWindowDisplay: string; // e.g. "2,000,000 tokens (2M)"
    maxOutputTokens: number;
    reasoningCapability: 'Native Hybrid' | 'Pure RL Reasoning' | 'Standard' | 'Thinking Slider' | 'Unbound Thinking';
    modality: string; // "Text, Vision, Audio, Video"
    license: string; // "Proprietary API", "MIT", "Llama 3.3 Community", "Apache 2.0"
  };
  
  pricing: ModelPricing;
  /** Figures written by hand: a lab's own report, or the reader's. */
  benchmarks: ModelBenchmarks;
  /** Results collected from independent sources, joined when the catalogue is put together. */
  scores?: ScoreReading[];
  
  strengths: string[];
  weaknesses: string[];
  bestFor: string[];
  
  links: {
    announcement?: string;
    paper?: string;
    playground?: string;
    openRouter?: string;
    huggingFace?: string;
    apiDocs?: string;
  };
  
  isUserAdded?: boolean;
}

export interface UserPersonalData {
  bookmarks: string[]; // model IDs
  notes: Record<string, { note: string; rating?: number; customTags?: string[]; updatedAt: string }>;
  customModels: ModelEntry[];
}

export interface LiveNewsStory {
  id: string;
  title: string;
  source: string;
  url: string;
  points?: number;
  commentsCount?: number;
  timeAgo: string;
  tag: 'Model Drop' | 'Benchmark' | 'Open Source' | 'Research' | 'Ecosystem';
}

export interface OpenRouterLiveModel {
  id: string;
  name: string;
  created?: number;
  context_length: number;
  pricing: {
    prompt: string;
    completion: string;
  };
  description?: string;
  top_provider?: {
    is_moderated: boolean;
  };
  reasoning?: any;
  architecture?: {
    modality?: string;
    input_modalities?: string[];
    output_modalities?: string[];
    tokenizer?: string;
    instruct_type?: string | null;
  };
}

export type ViewTab = 'bulletin' | 'arena' | 'live-wire' | 'calculator' | 'watchlist';
export type LayoutMode = 'cards' | 'bulletin-stream' | 'compact-table';
