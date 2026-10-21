import type { ModelEntry } from '../types/model';

export const PRIOR_MODELS: ModelEntry[] = [
  {
    id: 'gpt-5-5-terra',
    name: 'GPT-5.5',
    creator: 'OpenAI',
    creatorLogoColor: '#10A37F',
    version: '5.5 Terra',
    releaseDate: '2026-04-23',
    releaseDateFormatted: 'Apr 23, 2026',
    predecessor: 'GPT-4o',
    badge: 'Previous Gen Flagship',
    isNew: false,
    isTrending: false,
    categories: ['frontier', 'reasoning'],
    headline: 'OpenAI\'s late 2025 flagship that introduced early test-time scaling before the 5.6 Sol breakthrough.',
    summaryPoints: [
      'The direct predecessor to GPT-5.6 Sol.',
      'Brought significant improvements over GPT-4o and o1 in reasoning consistency.',
      'Paved the way for fully autonomous agent workflows.'
    ],
    beatsPredecessor: {
      highlight: 'A strong step up from GPT-4o with much lower hallucination rates.',
      keyGains: ['58.6% on SWE-bench Pro', 'Agentic workflow stability'],
      benchmarkDelta: 'SWE-bench Pro: 58.6% | GPQA Diamond: 93.6%'
    },
    competesWithFrontier: {
      stance: 'Competed fiercely with Claude 3.7 Sonnet during late 2025.',
      vsAnthropic: 'Stronger in math than 3.7 Sonnet, slightly weaker in coding.',
      vsOpenAI: 'Now replaced by GPT-5.6 Sol for high-end tasks.',
      keyDifferentiator: 'Solid, reliable late-2025 intelligence.'
    },
    specs: {
      parameters: 'Undisclosed MoE',
      architecture: 'Transformer with Test-Time Compute',
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 32768,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Vision, Audio',
      license: 'OpenAI API'
    },
    pricing: {
      inputPer1M: 5.00,
      outputPer1M: 30.00,
      isFreeTier: false,
      freeTierDetails: 'Paid API'
    },
    benchmarks: {
      gpqaDiamond: 93.6,
      sweBench: 58.6,
      sweBenchVariant: 'Verified'
    },
    strengths: ['Great math reasoning', 'Stable for 2025 standards'],
    weaknesses: ['Replaced by 5.6 Sol', 'Slower than modern variants'],
    bestFor: ['Legacy integrations', 'General reasoning'],
    links: { announcement: 'https://openai.com' }
  },
  {
    id: 'grok-4-5',
    name: 'Grok 4.5',
    creator: 'xAI',
    creatorLogoColor: '#000000',
    version: '4.5',
    releaseDate: '2026-07-16',
    releaseDateFormatted: 'Jul 16, 2026',
    predecessor: 'Grok 3',
    badge: 'Previous Colossus Gen',
    isNew: false,
    isTrending: false,
    categories: ['frontier', 'reasoning'],
    headline: 'xAI’s late 2025 release that first introduced DeepSearch 2.0 live integration.',
    summaryPoints: [
      'The direct predecessor to Grok 4.6.',
      'Brought significant coding improvements over Grok 3.',
      'Integrated heavily with X (Twitter) real-time data.'
    ],
    beatsPredecessor: {
      highlight: 'A jump in coding (64.7% on SWE-bench Pro) compared with Grok 3.',
      keyGains: ['64.7% on SWE-bench Pro', 'DeepSearch 2.0'],
      benchmarkDelta: 'SWE-bench Pro: 64.7%'
    },
    competesWithFrontier: {
      stance: 'Competed with Claude Fable 4.5 and GPT-5.5 Terra.',
      vsAnthropic: 'Better live data retrieval than Fable 4.5.',
      vsOpenAI: 'Similar mathematical reasoning to 5.5 Terra.',
      keyDifferentiator: 'Unfiltered real-time intelligence.'
    },
    specs: {
      parameters: 'Undisclosed MoE',
      architecture: 'MoE Transformer',
      contextWindowTokens: 500000,
      contextWindowDisplay: '500,000 tokens (500k)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision',
      license: 'xAI API'
    },
    pricing: {
      inputPer1M: 2.00,
      outputPer1M: 6.00,
      isFreeTier: false,
      freeTierDetails: 'SuperGrok Subscription'
    },
    benchmarks: {
      sweBench: 64.7,
      tokensPerSecond: 80,
      sweBenchVariant: 'Pro'
    },
    strengths: ['Real-time search', 'Solid coding'],
    weaknesses: ['Replaced by Grok 4.6'],
    bestFor: ['Real-time queries'],
    links: { announcement: 'https://x.ai' }
  },
  {
    id: 'qwen-3-5-max',
    name: 'Qwen 3.5 Max',
    creator: 'Alibaba Cloud',
    creatorLogoColor: '#FF6A00',
    version: '3.5 Max',
    releaseDate: '2026-02-17',
    releaseDateFormatted: 'Feb 17, 2026',
    predecessor: 'Qwen 2.5 Max',
    badge: 'Previous Open Frontier',
    isNew: false,
    isTrending: false,
    categories: ['open-weight', 'coding'],
    headline: 'Alibaba’s open-weight Max model, released in February 2026.',
    summaryPoints: [
      'The direct predecessor to Qwen 3.8 Max.',
      'An open-weight model with a 128k context window.',
      'Exceptional multilingual Asian language support.'
    ],
    beatsPredecessor: {
      highlight: 'A huge step up from Qwen 2.5 Max in coding and complex logic.',
      keyGains: ['Open weights', 'Better reasoning'],
      benchmarkDelta: 'No benchmark scores are published for this release.'
    },
    competesWithFrontier: {
      stance: 'Competed with Llama 4 and early Mistral Large versions.',
      vsAnthropic: 'Cheaper than Fable 4.5, but weaker in logic.',
      vsOpenAI: 'A strong open alternative to GPT-4o.',
      keyDifferentiator: 'Cost-effective open frontier model.'
    },
    specs: {
      parameters: '1.8 Trillion MoE',
      architecture: 'MoE Transformer',
      contextWindowTokens: 128000,
      contextWindowDisplay: '128,000 tokens (128k)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision',
      license: 'Alibaba Open License'
    },
    pricing: { inputPer1M: 0.30, outputPer1M: 1.00, isFreeTier: true, freeTierDetails: 'DashScope Free Tier' },
    benchmarks: {

    },
    strengths: ['Multilingual', 'Cheap API'],
    weaknesses: ['Replaced by Qwen 3.8 Max'],
    bestFor: ['Translation', 'Cost-effective workflows'],
    links: { announcement: 'https://qwenlm.github.io' }
  },
  {
    id: 'kimi-k2-7',
    name: 'Kimi K2.7 Code',
    creator: 'Moonshot AI',
    creatorLogoColor: '#8B5CF6',
    version: 'K2.7',
    releaseDate: '2026-06-12',
    releaseDateFormatted: 'Jun 12, 2026',
    predecessor: 'Kimi k1.5',
    badge: 'Previous Open Swarm',
    isNew: false,
    isTrending: false,
    categories: ['open-weight', 'reasoning'],
    headline: 'Moonshot’s late 2025 model that introduced the first iteration of Delta Attention.',
    summaryPoints: [
      'The direct predecessor to Kimi K3.',
      'Allowed for 1M context with much lower memory footprint.',
      'A code-focused release in the Kimi line.'
    ],
    beatsPredecessor: {
      highlight: 'Massive upgrade over Kimi 1.5 in context efficiency and coding.',
      keyGains: ['Code-focused release', 'Delta Attention V1'],
      benchmarkDelta: 'No benchmark scores are published for this release.'
    },
    competesWithFrontier: {
      stance: 'Competed with Qwen 3.5 Max and Llama 4.',
      vsAnthropic: 'Not quite Fable 4.5 level, but highly efficient for long contexts.',
      vsOpenAI: 'Good alternative for massive document analysis.',
      keyDifferentiator: 'Highly efficient 1M context.'
    },
    specs: {
      parameters: '1.2 Trillion MoE',
      architecture: 'Delta Attention MoE',
      contextWindowTokens: 262144,
      contextWindowDisplay: '262,144 tokens (262k)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision',
      license: 'Moonshot Open License'
    },
    pricing: {
      inputPer1M: 0.95,
      outputPer1M: 4.00,
      isFreeTier: false,
      freeTierDetails: 'Paid API — no free tier'
    },
    benchmarks: {

    },
    strengths: ['1M Context', 'Memory efficiency'],
    weaknesses: ['Replaced by K3'],
    bestFor: ['Long document analysis'],
    links: { announcement: 'https://kimi.moonshot.cn' }
  },
  {
    id: 'gemini-3-5-flash',
    name: 'Gemini 3.5 Flash',
    creator: 'Google',
    creatorLogoColor: '#4285F4',
    version: '3.5 Flash',
    releaseDate: '2026-05-19',
    releaseDateFormatted: 'May 19, 2026',
    predecessor: 'Gemini 1.5 Flash',
    badge: 'Previous Fast Tier',
    isNew: false,
    isTrending: false,
    categories: ['ultra-fast', 'multimodal'],
    headline: 'Google’s mid-2025 high-speed model that expanded multimodal capabilities.',
    summaryPoints: [
      'The direct predecessor to Gemini 3.7 Flash.',
      'Offered blazing fast speeds and native video parsing.',
      'A fast, inexpensive tier of the Gemini line.'
    ],
    beatsPredecessor: {
      highlight: 'Huge architectural improvements over the 1.5 generation.',
      keyGains: ['Faster time to first token', 'Faster TTFT'],
      benchmarkDelta: 'No benchmark scores are published for this release.'
    },
    competesWithFrontier: {
      stance: 'Competed with Claude 3.5 Haiku and GPT-4o-mini.',
      vsAnthropic: 'Better video processing than Haiku.',
      vsOpenAI: 'Faster and cheaper than GPT-4o-mini.',
      keyDifferentiator: 'Native hour-long video processing.'
    },
    specs: {
      parameters: 'Undisclosed',
      architecture: 'Multimodal Transformer',
      contextWindowTokens: 1048576,
      contextWindowDisplay: '1,048,576 tokens (1.05M)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision, Audio, Video',
      license: 'Google Cloud API'
    },
    pricing: {
      inputPer1M: 2.00,
      outputPer1M: 12.00,
      isFreeTier: true,
      freeTierDetails: 'Free Tier on AI Studio'
    },
    benchmarks: {

    },
    strengths: ['Video parsing', 'Low latency'],
    weaknesses: ['Lacks deep reasoning vs 3.7 Flash'],
    bestFor: ['Video analysis', 'Fast API responses'],
    links: { announcement: 'https://blog.google' }
  },
  {
    id: 'deepseek-r1',
    name: 'DeepSeek R1',
    creator: 'DeepSeek',
    creatorLogoColor: '#0EA5E9',
    version: 'R1',
    releaseDate: '2025-01-20',
    releaseDateFormatted: 'Jan 20, 2025',
    predecessor: 'DeepSeek V3',
    badge: 'Previous RL Breakthrough',
    isNew: false,
    isTrending: false,
    categories: ['open-weight', 'reasoning'],
    headline: 'The early 2025 open-weight reasoning model that sent shockwaves through the industry.',
    summaryPoints: [
      'The direct predecessor to DeepSeek R2.',
      'Proved that pure RL test-time compute could be achieved with open weights.',
      'Disrupted proprietary pricing models globally.'
    ],
    beatsPredecessor: {
      highlight: 'Introduced deep RL reasoning traces not present in V3.',
      keyGains: ['97.3% MATH-500', 'Massive logic gains'],
      benchmarkDelta: 'MATH-500: 97.3% | GPQA Diamond: 71.5% | SWE-bench Verified: 49.2%'
    },
    competesWithFrontier: {
      stance: 'Competed with OpenAI o1 and o3-mini.',
      vsAnthropic: 'Better math than Claude 3.5 Sonnet.',
      vsOpenAI: 'Matched o1 at a fraction of the cost.',
      keyDifferentiator: 'The original open-source RL reasoning titan.'
    },
    specs: {
      parameters: '671B MoE',
      architecture: 'MoE with RL Reasoning',
      contextWindowTokens: 128000,
      contextWindowDisplay: '128,000 tokens (128k)',
      maxOutputTokens: 32768,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code',
      license: 'MIT'
    },
    pricing: {
      inputPer1M: null,
      outputPer1M: null,
      isFreeTier: true,
      freeTierDetails: 'Open weights — free to run locally'
    },
    benchmarks: {
      mmluPro: 84,
      gpqaDiamond: 71.5,
      sweBench: 49.2,
      math500: 97.3,
      sweBenchVariant: 'Verified'
    },
    strengths: ['Incredible math', 'Open weights'],
    weaknesses: ['Lower SWE-bench than R2', 'Slower generation'],
    bestFor: ['Math proofs', 'Local reasoning'],
    links: { announcement: 'https://github.com/deepseek-ai/DeepSeek-R1' }
  },
  {
    id: 'mistral-2-large',
    name: 'Mistral 2 Large',
    creator: 'Mistral AI',
    creatorLogoColor: '#F25C19',
    version: '2 Large',
    releaseDate: '2025-07-24',
    releaseDateFormatted: 'Jul 24, 2025',
    predecessor: 'Mistral Large',
    badge: 'Previous Euro Flagship',
    isNew: false,
    isTrending: false,
    categories: ['frontier', 'coding'],
    headline: 'Mistral’s mid-2025 flagship that solidified European AI sovereignty.',
    summaryPoints: [
      'The direct predecessor to Mistral 3 Large.',
      'The second generation of Mistral\'s large open-weight model.',
      'Exceptional multilingual capabilities.'
    ],
    beatsPredecessor: {
      highlight: 'A huge step up from the original Mistral Large in logic and coding.',
      keyGains: ['Better tool calling', 'Better tool calling'],
      benchmarkDelta: 'No benchmark scores are published for this release.'
    },
    competesWithFrontier: {
      stance: 'Competed with Llama 3.1 405B and early GPT-4o versions.',
      vsAnthropic: 'Weaker in coding than Claude 3.5 Sonnet.',
      vsOpenAI: 'Similar performance to GPT-4o.',
      keyDifferentiator: 'European data sovereignty.'
    },
    specs: {
      parameters: '123B Dense',
      architecture: 'Dense Transformer',
      contextWindowTokens: 128000,
      contextWindowDisplay: '128,000 tokens (128k)',
      maxOutputTokens: 8192,
      reasoningCapability: 'Standard',
      modality: 'Text, Code',
      license: 'Mistral Commercial License'
    },
    pricing: {
      inputPer1M: null,
      outputPer1M: null,
      isFreeTier: false,
      freeTierDetails: 'Paid API'
    },
    benchmarks: {

    },
    strengths: ['Multilingual', 'Enterprise deployment'],
    weaknesses: ['Replaced by Mistral 3 Large'],
    bestFor: ['European enterprise'],
    links: { announcement: 'https://mistral.ai' }
  }
];
