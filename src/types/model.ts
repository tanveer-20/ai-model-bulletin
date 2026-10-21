export type ModelCategory = 'frontier' | 'reasoning' | 'open-weight' | 'coding' | 'multimodal' | 'ultra-fast';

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
  mmluPro?: number; // 0-100
  gpqaDiamond?: number; // 0-100
  sweBench?: number; // 0-100
  /**
   * Which SWE-bench the number is from.
   *
   * The variants are not interchangeable: SWE-bench Verified and SWE-bench Pro
   * score the same models on different task sets, and a table that shows one
   * label for two different benchmarks is lying about the comparison.
   */
  sweBenchVariant?: 'Verified' | 'Pro';
  math500?: number; // 0-100
  chatbotArenaElo?: number; // Elo score e.g. 1380
  humanEval?: number; // 0-100
  tokensPerSecond?: number; // Output speed estimate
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
  benchmarks: ModelBenchmarks;
  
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
