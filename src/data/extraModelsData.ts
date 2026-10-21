import type { ModelEntry } from '../types/model';

export const EXTRA_MODELS: ModelEntry[] = [
  // ================= OPENAI VARIANTS =================
  {
    id: 'gpt-5-6-terra',
    name: 'GPT-5.6 Terra',
    creator: 'OpenAI',
    creatorLogoColor: '#10A37F',
    version: '5.6 Terra',
    releaseDate: '2026-07-09',
    releaseDateFormatted: 'Jul 9, 2026',
    predecessor: 'GPT-5.5 / GPT-4o',
    badge: 'Balanced Intelligence',
    isNew: true,
    isTrending: false,
    categories: ['reasoning', 'coding'],
    headline: 'The workhorse of the GPT-5.6 family, balancing deep reasoning with fast latency for everyday engineering.',
    summaryPoints: [
      'Mid-tier model of the 5.6 family (Luna, Terra, Sol).',
      'Close to Sol on reasoning at a fraction of the price: $2.00 / $12.00 per 1M tokens.',
      'Highly optimized for API batch processing and RAG pipelines.'
    ],
    beatsPredecessor: {
      highlight: 'Massive efficiency gain over GPT-5.5, handling complex instructions 3x faster.',
      keyGains: ['63.4% on SWE-bench Pro', 'GPQA Diamond 92.9'],
      benchmarkDelta: 'SWE-bench Pro: 63.4% vs 58.6% (GPT-5.5) | GPQA Diamond: 92.9% vs 93.6%'
    },
    competesWithFrontier: {
      stance: 'Competes with Claude Fable 5 Sonnet and Gemini 3.7 Pro.',
      vsAnthropic: 'Matches Sonnet in coding, slightly faster in generation.',
      vsOpenAI: 'Replaces all GPT-4o and o1-preview use cases.',
      keyDifferentiator: 'The perfect balance of cost and intelligence for enterprise scaling.'
    },
    specs: {
      parameters: 'Undisclosed Dense',
      architecture: 'Transformer',
      contextWindowTokens: 1050000,
      contextWindowDisplay: '1,050,000 tokens (1.05M)',
      maxOutputTokens: 128000,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision',
      license: 'OpenAI API'
    },
    pricing: {
      inputPer1M: 2.00,
      outputPer1M: 12.00,
      isFreeTier: false,
      freeTierDetails: 'Paid API'
    },
    benchmarks: {
      gpqaDiamond: 92.9,
      sweBench: 63.4,
      sweBenchVariant: 'Pro'
    },
    strengths: ['Great API pricing', 'High reliability'],
    weaknesses: ['Not as capable at extreme multi-day tasks as Sol'],
    bestFor: ['General coding', 'Chatbots', 'RAG'],
    links: { announcement: 'https://openai.com' }
  },
  {
    id: 'gpt-5-6-luna',
    name: 'GPT-5.6 Luna',
    creator: 'OpenAI',
    creatorLogoColor: '#10A37F',
    version: '5.6 Luna',
    releaseDate: '2026-07-09',
    releaseDateFormatted: 'Jul 9, 2026',
    predecessor: 'GPT-5.5 Mini',
    badge: 'Ultra-Fast Free Tier',
    isNew: true,
    isTrending: false,
    categories: ['ultra-fast', 'multimodal'],
    headline: 'OpenAI’s fastest model, delivering 300 tokens/sec for real-time voice and free web chat.',
    summaryPoints: [
      'Powers the free tier of ChatGPT.',
      'Incredible speed designed for real-time speech translation and voice loops.',
      'Extremely cheap API cost.'
    ],
    beatsPredecessor: {
      highlight: '2x faster than GPT-5.5 Mini with drastically better context recall.',
      keyGains: ['300 tokens/sec', 'Near-perfect needle in haystack'],
      benchmarkDelta: 'SWE-bench Pro: 62.7% | GPQA Diamond: 92.3%'
    },
    competesWithFrontier: {
      stance: 'Competes with Claude 5 Haiku and Gemini 3.7 Flash.',
      vsAnthropic: 'Faster than Haiku, slightly lower coding.',
      vsOpenAI: 'Replaces GPT-4o-mini.',
      keyDifferentiator: 'Absolute lowest latency for real-time consumer apps.'
    },
    specs: {
      parameters: 'Undisclosed Distilled',
      architecture: 'Transformer',
      contextWindowTokens: 1050000,
      contextWindowDisplay: '1,050,000 tokens (1.05M)',
      maxOutputTokens: 128000,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision, Audio',
      license: 'OpenAI API'
    },
    pricing: {
      inputPer1M: 0.20,
      outputPer1M: 1.20,
      isFreeTier: false,
      freeTierDetails: 'Paid API — Luna needs a paid ChatGPT plan'
    },
    benchmarks: {
      gpqaDiamond: 92.3,
      sweBench: 62.7,
      sweBenchVariant: 'Pro'
    },
    strengths: ['Instant speed', 'Free for consumers'],
    weaknesses: ['Poor at complex math'],
    bestFor: ['Voice agents', 'Simple translation'],
    links: { announcement: 'https://openai.com' }
  },

  // ================= ANTHROPIC VARIANTS =================

  // ================= GEMINI VARIANTS =================

  // ================= RECALLED / LORE MODELS =================
];
