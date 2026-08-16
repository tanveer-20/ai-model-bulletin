import type { ModelEntry } from '../types/model';

export const PRIOR_MODELS: ModelEntry[] = [
  {
    id: 'gpt-5-5-terra',
    name: 'GPT-5.5 Terra',
    creator: 'OpenAI',
    creatorLogoColor: '#10A37F',
    version: '5.5 Terra',
    releaseDate: '2025-11-15',
    releaseDateFormatted: 'Nov 15, 2025',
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
      keyGains: ['80.1% SWE-bench', 'Agentic workflow stability'],
      benchmarkDelta: 'SWE-bench: 80.1% vs 65.2% (GPT-4o)'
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
      contextWindowTokens: 500000,
      contextWindowDisplay: '500,000 tokens (500k)',
      maxOutputTokens: 32768,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Vision, Audio',
      license: 'OpenAI API'
    },
    pricing: { inputPer1M: 2.00, outputPer1M: 8.00, isFreeTier: false, freeTierDetails: 'Paid API' },
    benchmarks: { mmluPro: 92.4, gpqaDiamond: 84.1, sweBench: 80.1, math500: 96.5, chatbotArenaElo: 1405, humanEval: 94.2, tokensPerSecond: 100 },
    strengths: ['Great math reasoning', 'Stable for 2025 standards'],
    weaknesses: ['Replaced by 5.6 Sol', 'Slower than modern variants'],
    bestFor: ['Legacy integrations', 'General reasoning'],
    links: { announcement: 'https://openai.com' }
  },
  {
    id: 'claude-fable-4-5',
    name: 'Claude Fable 4.5',
    creator: 'Anthropic',
    creatorLogoColor: '#D97706',
    version: 'Fable 4.5',
    releaseDate: '2025-10-22',
    releaseDateFormatted: 'Oct 22, 2025',
    predecessor: 'Claude 3.5 Sonnet',
    badge: 'Previous Gen Coding SOTA',
    isNew: false,
    isTrending: false,
    categories: ['frontier', 'coding'],
    headline: 'The model that defined late 2025 software engineering before the Fable 5 Mythos update.',
    summaryPoints: [
      'The direct predecessor to Claude Fable 5.',
      'Achieved 81.1% on SWE-bench, making it the undisputed coding king of late 2025.',
      'Introduced early versions of autonomous Computer Use.'
    ],
    beatsPredecessor: {
      highlight: 'Massive upgrade over the legendary 3.5 Sonnet in long-context coding.',
      keyGains: ['81.1% SWE-bench', 'True multi-file refactoring'],
      benchmarkDelta: 'SWE-bench: 81.1% vs 64.0% (3.5 Sonnet)'
    },
    competesWithFrontier: {
      stance: 'Competed closely with GPT-5.5 Terra.',
      vsAnthropic: 'Now replaced by Fable 5 Mythos.',
      vsOpenAI: 'Better at coding than GPT-5.5 Terra.',
      keyDifferentiator: 'The standard for cursor and copilot in late 2025.'
    },
    specs: {
      parameters: 'Undisclosed',
      architecture: 'Transformer',
      contextWindowTokens: 200000,
      contextWindowDisplay: '200,000 tokens (200k)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision',
      license: 'Anthropic API'
    },
    pricing: { inputPer1M: 3.00, outputPer1M: 15.00, isFreeTier: false, freeTierDetails: 'Paid API' },
    benchmarks: { mmluPro: 91.2, gpqaDiamond: 83.5, sweBench: 81.1, math500: 95.1, chatbotArenaElo: 1410, humanEval: 95.4, tokensPerSecond: 90 },
    strengths: ['Clean git diffs', 'Architectural planning'],
    weaknesses: ['Lacks the proactive multi-day stamina of Fable 5'],
    bestFor: ['Standard web dev', 'Legacy Cursor projects'],
    links: { announcement: 'https://anthropic.com' }
  },
  {
    id: 'grok-4-5',
    name: 'Grok 4.5',
    creator: 'xAI',
    creatorLogoColor: '#000000',
    version: '4.5',
    releaseDate: '2025-12-05',
    releaseDateFormatted: 'Dec 5, 2025',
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
      highlight: 'A huge jump in coding (79.2% SWE-bench) compared to Grok 3.',
      keyGains: ['79.2% SWE-bench', 'DeepSearch 2.0'],
      benchmarkDelta: 'SWE-bench: 79.2% vs 64.5% (Grok 3)'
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
      contextWindowTokens: 128000,
      contextWindowDisplay: '128,000 tokens (128k)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision',
      license: 'xAI API'
    },
    pricing: { inputPer1M: 2.00, outputPer1M: 10.00, isFreeTier: false, freeTierDetails: 'SuperGrok Subscription' },
    benchmarks: { mmluPro: 90.8, gpqaDiamond: 82.1, sweBench: 79.2, math500: 95.8, chatbotArenaElo: 1402, humanEval: 94.8, tokensPerSecond: 110 },
    strengths: ['Real-time search', 'Solid coding'],
    weaknesses: ['Replaced by Grok 4.6'],
    bestFor: ['Real-time queries'],
    links: { announcement: 'https://x.ai' }
  },
  {
    id: 'meta-muse-gen-1',
    name: 'Meta Muse Gen 1',
    creator: 'Meta',
    creatorLogoColor: '#0668E1',
    version: 'Gen 1',
    releaseDate: '2025-09-18',
    releaseDateFormatted: 'Sep 18, 2025',
    predecessor: 'Llama 4 Vision',
    badge: 'Previous Open Creative',
    isNew: false,
    isTrending: false,
    categories: ['open-weight', 'multimodal'],
    headline: 'Meta’s first foray into the Muse line, focusing on spatial and creative UI generation.',
    summaryPoints: [
      'The direct predecessor to Meta Muse Spark.',
      'Bridged the gap between Llama 4 and true native multimodal generation.',
      'Open weights for local use.'
    ],
    beatsPredecessor: {
      highlight: 'Introduced basic native spatial reasoning not present in Llama 4.',
      keyGains: ['71.3% SWE-bench', 'Early spatial UI generation'],
      benchmarkDelta: 'SWE-bench: 71.3% vs 68.3% (Llama 4 Vision)'
    },
    competesWithFrontier: {
      stance: 'Competed with early late-2025 multimodal models.',
      vsAnthropic: 'Weaker in logic than Fable 4.5.',
      vsOpenAI: 'Open weight alternative to early GPT-5.',
      keyDifferentiator: 'Free local creative generation.'
    },
    specs: {
      parameters: '200B MoE',
      architecture: 'Multimodal Transformer',
      contextWindowTokens: 256000,
      contextWindowDisplay: '256,000 tokens (256k)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision',
      license: 'Llama Community License'
    },
    pricing: { inputPer1M: 0.15, outputPer1M: 0.60, isFreeTier: true, freeTierDetails: 'Local execution' },
    benchmarks: { mmluPro: 89.2, gpqaDiamond: 80.1, sweBench: 71.3, math500: 90.1, chatbotArenaElo: 1395, humanEval: 91.2, tokensPerSecond: 100 },
    strengths: ['Open weights', 'Creative writing'],
    weaknesses: ['No native video like Muse Spark'],
    bestFor: ['Local creative bots'],
    links: { announcement: 'https://ai.meta.com' }
  },
  {
    id: 'qwen-3-5-max',
    name: 'Qwen 3.5 Max',
    creator: 'Alibaba Cloud',
    creatorLogoColor: '#FF6A00',
    version: '3.5 Max',
    releaseDate: '2025-11-20',
    releaseDateFormatted: 'Nov 20, 2025',
    predecessor: 'Qwen 2.5 Max',
    badge: 'Previous Open Frontier',
    isNew: false,
    isTrending: false,
    categories: ['open-weight', 'coding'],
    headline: 'Alibaba’s late 2025 massive open-weight model that first broke the 70% SWE-bench barrier for open models.',
    summaryPoints: [
      'The direct predecessor to Qwen 3.8 Max.',
      'Achieved 73.0% SWE-bench, proving open-weights could compete with proprietary APIs.',
      'Exceptional multilingual Asian language support.'
    ],
    beatsPredecessor: {
      highlight: 'A huge step up from Qwen 2.5 Max in coding and complex logic.',
      keyGains: ['73.0% SWE-bench', 'Better reasoning'],
      benchmarkDelta: 'SWE-bench: 73.0% vs 45.8% (Qwen 2.5 Max)'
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
    benchmarks: { mmluPro: 90.5, gpqaDiamond: 81.2, sweBench: 73.0, math500: 93.4, chatbotArenaElo: 1400, humanEval: 92.5, tokensPerSecond: 85 },
    strengths: ['Multilingual', 'Cheap API'],
    weaknesses: ['Replaced by Qwen 3.8 Max'],
    bestFor: ['Translation', 'Cost-effective workflows'],
    links: { announcement: 'https://qwenlm.github.io' }
  },
  {
    id: 'kimi-k2-7',
    name: 'Kimi K2.7',
    creator: 'Moonshot AI',
    creatorLogoColor: '#8B5CF6',
    version: 'K2.7',
    releaseDate: '2025-10-10',
    releaseDateFormatted: 'Oct 10, 2025',
    predecessor: 'Kimi k1.5',
    badge: 'Previous Open Swarm',
    isNew: false,
    isTrending: false,
    categories: ['open-weight', 'reasoning'],
    headline: 'Moonshot’s late 2025 model that introduced the first iteration of Delta Attention.',
    summaryPoints: [
      'The direct predecessor to Kimi K3.',
      'Allowed for 1M context with much lower memory footprint.',
      'Solid coding performance at 71.2% SWE-bench.'
    ],
    beatsPredecessor: {
      highlight: 'Massive upgrade over Kimi 1.5 in context efficiency and coding.',
      keyGains: ['71.2% SWE-bench', 'Delta Attention V1'],
      benchmarkDelta: 'SWE-bench: 71.2% vs 46.2% (Kimi 1.5)'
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
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision',
      license: 'Moonshot Open License'
    },
    pricing: { inputPer1M: 0.40, outputPer1M: 1.50, isFreeTier: true, freeTierDetails: 'Kimi web free tier' },
    benchmarks: { mmluPro: 89.4, gpqaDiamond: 80.5, sweBench: 71.2, math500: 92.1, chatbotArenaElo: 1390, humanEval: 91.8, tokensPerSecond: 80 },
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
    releaseDate: '2025-08-12',
    releaseDateFormatted: 'Aug 12, 2025',
    predecessor: 'Gemini 1.5 Flash',
    badge: 'Previous Fast Tier',
    isNew: false,
    isTrending: false,
    categories: ['ultra-fast', 'multimodal'],
    headline: 'Google’s mid-2025 high-speed model that expanded multimodal capabilities.',
    summaryPoints: [
      'The direct predecessor to Gemini 3.7 Flash.',
      'Offered blazing fast speeds and native video parsing.',
      'Achieved 68.2% on SWE-bench.'
    ],
    beatsPredecessor: {
      highlight: 'Huge architectural improvements over the 1.5 generation.',
      keyGains: ['68.2% SWE-bench', 'Faster TTFT'],
      benchmarkDelta: 'SWE-bench: 68.2% vs 40.2% (1.5 Flash)'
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
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 8192,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision, Audio, Video',
      license: 'Google Cloud API'
    },
    pricing: { inputPer1M: 0.10, outputPer1M: 0.40, isFreeTier: true, freeTierDetails: 'Free Tier on AI Studio' },
    benchmarks: { mmluPro: 87.5, gpqaDiamond: 75.2, sweBench: 68.2, math500: 91.4, chatbotArenaElo: 1385, humanEval: 90.1, tokensPerSecond: 160 },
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
      benchmarkDelta: 'MATH-500: 97.3% vs 90.2% (V3)'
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
      maxOutputTokens: 8192,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code',
      license: 'MIT'
    },
    pricing: { inputPer1M: 0.55, outputPer1M: 2.19, isFreeTier: true, freeTierDetails: 'Local execution' },
    benchmarks: { mmluPro: 89.2, gpqaDiamond: 71.5, sweBench: 49.2, math500: 97.3, chatbotArenaElo: 1390, humanEval: 92.0, tokensPerSecond: 60 },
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
      'Achieved 61.1% on SWE-bench.',
      'Exceptional multilingual capabilities.'
    ],
    beatsPredecessor: {
      highlight: 'A huge step up from the original Mistral Large in logic and coding.',
      keyGains: ['61.1% SWE-bench', 'Better tool calling'],
      benchmarkDelta: 'SWE-bench: 61.1% vs 35.1% (Original Large)'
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
    pricing: { inputPer1M: 2.00, outputPer1M: 6.00, isFreeTier: false, freeTierDetails: 'Paid API' },
    benchmarks: { mmluPro: 84.0, gpqaDiamond: 70.1, sweBench: 61.1, math500: 82.4, chatbotArenaElo: 1370, humanEval: 88.5, tokensPerSecond: 75 },
    strengths: ['Multilingual', 'Enterprise deployment'],
    weaknesses: ['Replaced by Mistral 3 Large'],
    bestFor: ['European enterprise'],
    links: { announcement: 'https://mistral.ai' }
  }
];
