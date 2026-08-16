import type { ModelEntry } from '../types/model';
import { EXTRA_MODELS } from './extraModelsData.js';
import { PRIOR_MODELS } from './priorModelsData.js';

const RAW_MODELS: ModelEntry[] = [
  {
    id: 'gpt-5-6-sol',
    name: 'GPT-5.6 Sol',
    creator: 'OpenAI',
    creatorLogoColor: '#10A37F',
    version: '5.6 Sol (Flagship)',
    releaseDate: '2026-07-28',
    releaseDateFormatted: 'Jul 28, 2026',
    predecessor: 'GPT-5.5 Terra',
    badge: 'Frontier SOTA Titan',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'reasoning', 'coding', 'multimodal'],
    headline: 'OpenAI\'s flagship high-intelligence model built for multi-day autonomous agents, scientific research, and Ultrafast Cerebras inference.',
    summaryPoints: [
      'Top-tier tier of the GPT-5.6 family (Sol, Terra, Luna) offering deep test-time compute scaling.',
      'Achieves 88.6% on SWE-bench Verified and 99.1% on MATH-500, setting a new global intelligence watermark.',
      'Features "Ultrafast Sol" mode running on dedicated wafer-scale clusters generating 400+ tokens/second.',
      'Autonomous multi-turn agent stamina capable of running 48+ hour coding and refactoring jobs without human loop.'
    ],
    beatsPredecessor: {
      highlight: 'Generational leap over GPT-5.5 Terra: 3x lower reasoning hallucination, 88.6% SWE-bench, and native tool orchestration across terminals, browsers, and codebases.',
      keyGains: [
        '+16.2% absolute gain on SWE-bench Verified over GPT-5.5 Terra',
        'Ultrafast hardware mode slashes multi-step agent latency by 75%',
        'Seamless memory persistence across weeks of developer conversations',
        'Tiered token compute budget allows fine-grained cost control per task'
      ],
      benchmarkDelta: 'SWE-bench: 88.6% vs 80.1% (GPT-5.5) | MATH-500: 99.1% vs 95.8% | Arena Elo: ~1465'
    },
    competesWithFrontier: {
      stance: 'The reigning American frontier standard; competes directly with Anthropic Claude Fable 5 on autonomous coding and agentic stamina.',
      vsAnthropic: 'Rivals Claude Fable 5 in deep reasoning; Claude Fable 5 maintains higher aesthetic taste and cleaner git diffs, while GPT-5.6 Sol wins in mathematical proofs and Ultrafast throughput.',
      vsOpenAI: 'Flagship replacement for older GPT-4o / o1 / o3 models; 10x more reliable in recursive agentic workflows.',
      keyDifferentiator: 'Unmatched raw STEM problem solving combined with Cerebras-powered 400+ tok/s Ultrafast inference mode.'
    },
    specs: {
      parameters: 'Undisclosed Multi-Trillion MoE',
      architecture: 'Test-Time Scaling Transformer with Adaptive Agentic Budget',
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 128000,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision, Audio, Video',
      license: 'OpenAI Commercial API / ChatGPT Pro'
    },
    pricing: {
      inputPer1M: 2.50,
      outputPer1M: 10.00,
      isFreeTier: true,
      freeTierDetails: 'Luna tier is free on ChatGPT web; Sol tier includes daily free quota for Pro/Plus tiers.'
    },
    benchmarks: {
      mmluPro: 94.8,
      gpqaDiamond: 89.4,
      sweBench: 88.6,
      math500: 99.1,
      chatbotArenaElo: 1465,
      humanEval: 99.2,
      tokensPerSecond: 400
    },
    strengths: [
      'Highest raw STEM, mathematics, and Olympiad benchmark scores on earth',
      'Ultrafast Cerebras inference mode provides instantaneous 400 tok/s delivery',
      'Exceptional multi-day autonomous agent execution without drift'
    ],
    weaknesses: [
      'API costs on full Sol deep thinking mode can accumulate on massive repositories',
      'Proprietary closed cloud weights'
    ],
    bestFor: [
      'Deep scientific discovery, formal verification, and algorithmic synthesis',
      'Autonomous multi-day engineering agents refactoring massive legacy codebases',
      'Ultra-low-latency real-time voice and reasoning agent loops'
    ],
    links: {
      announcement: 'https://openai.com/index/gpt-5-6/',
      playground: 'https://chatgpt.com',
      apiDocs: 'https://platform.openai.com/docs/models#gpt-5-6'
    }
  },
  {
    id: 'claude-fable-5',
    name: 'Claude Fable 5',
    creator: 'Anthropic',
    creatorLogoColor: '#D97706',
    version: 'Fable 5 (Mythos-Class)',
    releaseDate: '2026-06-30',
    releaseDateFormatted: 'Jun 30, 2026',
    predecessor: 'Claude Fable 4.5',
    badge: 'Mythos-Class Agentic SOTA',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'reasoning', 'coding', 'multimodal'],
    headline: 'Anthropic\'s Mythos-class autonomous flagship engineered specifically for proactive, multi-day self-directed coding and architectural execution.',
    summaryPoints: [
      'Pioneers proactive autonomous agent sessions: independently investigates bugs, plans architectures, tests, and verifies across multi-day loops.',
      'Achieves 89.2% on SWE-bench Verified, leading the industry in software engineering reliability and zero-syntax-error generation.',
      'Deeply integrated with Claude Code 2.0 CLI and autonomous desktop Computer Use.',
      'Specialized low-restriction research edition (Claude Mythos 5) deployed under Project Glasswing.'
    ],
    beatsPredecessor: {
      highlight: 'Massive upgrade over Claude Fable 4.5: introduces true multi-day agentic stamina, eliminating looping bugs and context drift in large projects.',
      keyGains: [
        '+18.9% gain on SWE-bench Verified over Claude Fable 4.5 (89.2% vs 81.1%)',
        'Autonomous self-directed test suite creation and self-healing verification loops',
        'Controllable continuous thinking budget up to 256k tokens per turn',
        'Exceptional human-grade software architecture blueprints with zero boilerplate'
      ],
      benchmarkDelta: 'SWE-bench: 89.2% vs 81.1% (Fable 4.5) | GPQA Diamond: 88.5% vs 79.2% | Arena Elo: ~1468'
    },
    competesWithFrontier: {
      stance: 'The ultimate standard for software engineering and agentic workflows; neck-and-neck with OpenAI GPT-5.6 Sol on frontier intelligence.',
      vsAnthropic: 'Replaces Claude Fable 4.5 with true multi-day autonomous stamina and 3x deeper architectural planning.',
      vsOpenAI: 'Beats GPT-5.6 Sol in code style elegance, diff cleanliness, and minimal cognitive drift in multi-hour terminal sessions.',
      keyDifferentiator: 'Proactive autonomous agent loop that anticipates downstream bugs and structures enterprise software flawlessly.'
    },
    specs: {
      parameters: 'Undisclosed Mythos-Class Architecture',
      architecture: 'Autoregressive Transformer with Continuous Proactive Thinking',
      contextWindowTokens: 500000,
      contextWindowDisplay: '500,000 tokens (500k)',
      maxOutputTokens: 128000,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision',
      license: 'Anthropic Commercial API'
    },
    pricing: {
      inputPer1M: 3.00,
      outputPer1M: 15.00,
      isFreeTier: true,
      freeTierDetails: 'Accessible with message limits on free Claude.ai web.'
    },
    benchmarks: {
      mmluPro: 94.2,
      gpqaDiamond: 88.5,
      sweBench: 89.2,
      math500: 98.4,
      chatbotArenaElo: 1468,
      humanEval: 99.4,
      tokensPerSecond: 110
    },
    strengths: [
      'Number #1 coding benchmark and real-world repository engineering model',
      'Unmatched architectural reasoning, clean minimal diffs, and precise adherence to standards',
      'Proactive agentic self-healing in terminal workflows (Claude Code)'
    ],
    weaknesses: [
      'Premium pricing for long reasoning tokens ($3 / $15 per 1M tokens)',
      'Context window (500k) is smaller than Gemini 3.7 (2M) or MiniMax (4M)'
    ],
    bestFor: [
      'End-to-end full-stack application development from scratch',
      'Autonomous refactoring agents executing multi-step issue queues',
      'High-reliability enterprise architecture review and compliance auditing'
    ],
    links: {
      announcement: 'https://www.anthropic.com/news/claude-fable-5',
      playground: 'https://claude.ai',
      apiDocs: 'https://docs.anthropic.com/'
    }
  },
  {
    id: 'grok-4-6',
    name: 'Grok 4.6',
    creator: 'xAI',
    creatorLogoColor: '#000000',
    version: '4.6 (Colossus SOTA)',
    releaseDate: '2026-08-10',
    releaseDateFormatted: 'Aug 10, 2026',
    predecessor: 'Grok 4.5',
    badge: 'Colossus Cluster Titan',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'reasoning', 'coding', 'multimodal'],
    headline: 'xAI\'s August 2026 release trained with agentic RL and synthetic datasets on the expanded Memphis Colossus cluster for long-horizon stamina.',
    summaryPoints: [
      'Trained on 200,000+ liquid-cooled NVIDIA Blackwell & H100 GPUs on xAI\'s expanded supercluster.',
      'Engineered specifically for long-horizon agentic tasks in IDEs (Cursor, Copilot) and interactive terminal workflows.',
      'Native integration with real-time global live feeds and DeepSearch 3.0 synthesis.',
      'Arena Elo rating topping ~1460+, rivaling GPT-5.6 Sol and Claude Fable 5.'
    ],
    beatsPredecessor: {
      highlight: 'Generational leap over Grok 4.5 in agentic stamina, eliminating repetitive conversational looping and elevating coding from 79.2% to 84.8% on SWE-bench.',
      keyGains: [
        '+5.6% jump on SWE-bench Verified coding benchmark over Grok 4.5',
        'DeepSearch 3.0 recursively queries and verifies hundreds of live sources in parallel',
        'Native tool integration into Cursor and GitHub Copilot with sub-second autocomplete',
        'Rigorous mathematical logic and Olympiad proof deduction'
      ],
      benchmarkDelta: 'SWE-bench: 84.8% vs 79.2% (Grok 4.5) | MATH-500: 98.7% vs 95.1% | Arena Elo: ~1460'
    },
    competesWithFrontier: {
      stance: 'Competes directly with OpenAI GPT-5.6 Sol and Anthropic Claude Fable 5 while providing superior real-time live data integration.',
      vsAnthropic: 'Claude Fable 5 leads in nuanced software architecture; Grok 4.6 provides faster live web search and real-time world telemetry.',
      vsOpenAI: 'Competes directly with GPT-5.6 Sol on hard STEM proofs and coding while providing unfiltered scientific explanations.',
      keyDifferentiator: 'Colossus Blackwell supercluster scale compute + real-time global live data integration + IDE agent stamina.'
    },
    specs: {
      parameters: 'Undisclosed Dense/MoE (~500B+ active)',
      architecture: 'MoE Transformer with DeepSearch 3.0 Agentic Thinking',
      contextWindowTokens: 256000,
      contextWindowDisplay: '256,000 tokens (256k)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code, Vision',
      license: 'xAI API / SuperGrok'
    },
    pricing: {
      inputPer1M: 2.50,
      outputPer1M: 12.00,
      isFreeTier: false,
      freeTierDetails: 'Included with SuperGrok subscription; pay-per-token API on xAI console.'
    },
    benchmarks: {
      mmluPro: 93.8,
      gpqaDiamond: 87.2,
      sweBench: 84.8,
      math500: 98.7,
      chatbotArenaElo: 1462,
      humanEval: 98.1,
      tokensPerSecond: 130
    },
    strengths: [
      'World-class real-time information retrieval via DeepSearch and live telemetry',
      'Exceptional math/physics Olympiad deduction and high-speed terminal coding',
      'High agentic stamina in Cursor and Copilot integration'
    ],
    weaknesses: [
      'No permanent free developer API tier',
      '256k context is smaller than Gemini 3.7 (2M tokens)'
    ],
    bestFor: [
      'Real-time market, tech news, and live intelligence synthesis',
      'Hard STEM problems, Olympiad mathematics, and physics simulation',
      'High-speed agentic coding inside Cursor and terminal'
    ],
    links: {
      announcement: 'https://x.ai/blog/grok-4',
      playground: 'https://grok.com'
    }
  },
  {
    id: 'meta-muse-spark',
    name: 'Meta Muse Spark',
    creator: 'Meta',
    creatorLogoColor: '#0668E1',
    version: '1.0 (Spark MoE)',
    releaseDate: '2026-08-14',
    releaseDateFormatted: 'Aug 14, 2026',
    predecessor: 'Meta Muse Gen 1',
    badge: 'Creative Open-Weight Titan',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'open-weight', 'multimodal'],
    headline: 'Meta\'s new open-weight multimodal flagship designed for extreme creative agency, rapid native video generation, and spatial reasoning.',
    summaryPoints: [
      'Built on the Llama 4 foundation but explicitly fine-tuned for high-end creative agency and visual understanding.',
      'World-class native 3D and video generation capabilities running fully locally.',
      '100% open-weights release, empowering local developers with desktop-class edge AI.',
      'Achieves 84.1% on SWE-bench Verified and 94.2% on MMLU-Pro.'
    ],
    beatsPredecessor: {
      highlight: 'A massive architectural shift from Meta Muse Gen 1, incorporating native diffusion and spatial reasoning into the core transformer.',
      keyGains: [
        '+15.8% jump on SWE-bench Verified coding over Meta Muse Gen 1',
        'Native text-to-video and text-to-3D directly in the prompt stream',
        'Radically lower VRAM requirements through extreme quantization (runs on 16GB VRAM)',
        'Superior creative writing, zero-shot design, and spatial UI/UX generation'
      ],
      benchmarkDelta: 'SWE-bench: 84.1% vs 71.3% (Muse Gen 1) | MMLU-Pro: 94.2% vs 89.1% | Arena Elo: ~1452'
    },
    competesWithFrontier: {
      stance: 'The ultimate open-weights creative titan, challenging Claude Fable 5 on nuanced writing and UI generation, completely for free.',
      vsAnthropic: 'While Claude Fable 5 dominates backend architecture, Meta Muse Spark excels at frontend UI/UX, generative assets, and creative prose.',
      vsOpenAI: 'Challenges GPT-5.6 Sol on native multimodal video and 3D object generation without API lock-in.',
      keyDifferentiator: 'Unrestricted open-weight spatial/video multimodal capabilities running locally.'
    },
    specs: {
      parameters: '400B MoE (~65B active)',
      architecture: 'Native Multimodal Transformer with Spatial Diffusion',
      contextWindowTokens: 500000,
      contextWindowDisplay: '500,000 tokens (500k)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Standard',
      modality: 'Text, Code, Vision, Audio, Video, 3D',
      license: 'Meta Llama Community License'
    },
    pricing: {
      inputPer1M: 0.15,
      outputPer1M: 0.60,
      isFreeTier: true,
      freeTierDetails: '100% Free local execution via Ollama/vLLM & API providers.'
    },
    benchmarks: {
      mmluPro: 94.2,
      gpqaDiamond: 85.1,
      sweBench: 84.1,
      math500: 94.7,
      chatbotArenaElo: 1452,
      humanEval: 95.8,
      tokensPerSecond: 125
    },
    strengths: [
      'Unrestricted open-weight multimodal capabilities (Video, 3D, Vision)',
      'Unmatched creative writing, frontend UI generation, and spatial awareness',
      'Extremely fast 125 tok/s output speed on cloud providers'
    ],
    weaknesses: [
      'Slightly weaker at complex multi-day backend engineering compared to Claude Fable 5',
      'Reasoning logic on Olympiad Math trails behind OpenAI Sol'
    ],
    bestFor: [
      'Creative writing, world-building, and unconstrained multimodal generation',
      'Frontend engineering, UI/UX prototyping, and graphical assets',
      'Local on-device multimedia agents'
    ],
    links: {
      announcement: 'https://ai.meta.com/blog/muse-spark/',
      playground: 'https://huggingface.co/chat'
    }
  },
  {
    id: 'mistral-3-large',
    name: 'Mistral 3 Large',
    creator: 'Mistral AI',
    creatorLogoColor: '#F25C19',
    version: '3.0 (Large)',
    releaseDate: '2026-07-24',
    releaseDateFormatted: 'Jul 24, 2026',
    predecessor: 'Mistral 2 Large',
    badge: 'European Frontier',
    isNew: true,
    isTrending: false,
    categories: ['frontier', 'open-weight', 'reasoning', 'coding'],
    headline: 'Mistral\'s new flagship with deep multi-step reasoning capabilities and unparalleled European multilingual fluency.',
    summaryPoints: [
      'Introduces "Le Penseur" architecture for continuous chain-of-thought scaling during generation.',
      'Open-weights for research, commercial license for enterprise deployment.',
      'Achieves 81.2% on SWE-bench Verified and 92.5% on MMLU-Pro.',
      'Designed to run locally on multi-GPU workstation clusters.'
    ],
    beatsPredecessor: {
      highlight: 'A massive jump in coding and math logic over Mistral Large 2, effectively matching American frontier models.',
      keyGains: [
        '+20.1% improvement on SWE-bench Verified coding',
        'Deep reasoning tokens for mathematical problem solving',
        'Native function calling with 99.8% schema adherence'
      ],
      benchmarkDelta: 'SWE-bench: 81.2% vs 61.1% | MMLU-Pro: 92.5% vs 84.0% | Arena Elo: ~1445'
    },
    competesWithFrontier: {
      stance: 'The European alternative to Claude Fable 5, offering near-parity in coding with complete data sovereignty.',
      vsAnthropic: 'Trails Claude Fable 5 slightly in complex multi-file engineering but offers on-prem deployment.',
      vsOpenAI: 'Matches GPT-5.6 Sol in standard reasoning tasks, but lacks native multimodal video/audio parsing.',
      keyDifferentiator: 'Data sovereignty and deep European language capabilities.'
    },
    specs: {
      parameters: '240B Dense',
      architecture: 'Dense Transformer with "Le Penseur" Reasoning',
      contextWindowTokens: 256000,
      contextWindowDisplay: '256,000 tokens (256k)',
      maxOutputTokens: 16384,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code',
      license: 'Mistral Research / Commercial License'
    },
    pricing: {
      inputPer1M: 0.90,
      outputPer1M: 2.70,
      isFreeTier: false,
      freeTierDetails: 'Requires La Plateforme API account.'
    },
    benchmarks: {
      mmluPro: 92.5,
      gpqaDiamond: 82.1,
      sweBench: 81.2,
      math500: 93.4,
      chatbotArenaElo: 1445,
      humanEval: 92.8,
      tokensPerSecond: 90
    },
    strengths: [
      'Unmatched European multilingual fluency (French, German, Spanish, Italian)',
      'Enterprise-grade data sovereignty',
      'Extremely high precision in JSON schema generation'
    ],
    weaknesses: [
      'No native vision or audio modalities',
      'API pricing is slightly higher than Chinese alternatives like Qwen 3.8 Max'
    ],
    bestFor: [
      'European enterprise deployments',
      'Strict data privacy environments',
      'Reliable JSON-driven agent workflows'
    ],
    links: {
      announcement: 'https://mistral.ai/news/mistral-3-large/',
      playground: 'https://chat.mistral.ai'
    }
  },
  {
    id: 'apple-intelligence-foundation-2',
    name: 'Apple Foundation 2',
    creator: 'Apple',
    creatorLogoColor: '#000000',
    version: 'Foundation 2',
    releaseDate: '2026-06-10',
    releaseDateFormatted: 'Jun 10, 2026',
    predecessor: 'Apple Foundation 1',
    badge: 'On-Device Powerhouse',
    isNew: false,
    isTrending: false,
    categories: ['frontier', 'multimodal', 'ultra-fast'],
    headline: 'Apple\'s WWDC26 breakthrough on-device model, powering iOS 20 with unprecedented contextual awareness and zero latency.',
    summaryPoints: [
      'Fully localized processing running on the A20 Pro neural engine with 0ms network latency.',
      'Deep OS integration allowing the model to see, parse, and interact with the screen natively.',
      'Unparalleled privacy with Private Cloud Compute fallback for queries too large for on-device processing.',
      'Achieves the highest human preference scores for personal assistant use cases.'
    ],
    beatsPredecessor: {
      highlight: 'Massive upgrade in context window and reasoning capabilities over the original iOS 18 Apple Intelligence model.',
      keyGains: [
        'Expanded on-device context window to 32k tokens',
        'Native visual screen understanding without taking screenshots',
        'Radically reduced memory footprint via 3-bit quantization'
      ],
      benchmarkDelta: 'Human Preference: 94% win rate | MMLU: 81.5% | Arena Elo: ~1380 (On-device category)'
    },
    competesWithFrontier: {
      stance: 'Not designed to compete on SWE-bench against Claude Fable 5, but dominates all frontier models in on-device latency and OS integration.',
      vsAnthropic: 'Trails Claude Fable 5 in coding and math, but beats it in personal context and latency.',
      vsOpenAI: 'Serves a completely different purpose than GPT-5.6 Sol; prioritizes local privacy over maximum parameter count.',
      keyDifferentiator: '0ms latency, OS-level screen understanding, and 100% data privacy.'
    },
    specs: {
      parameters: '~8B Active (On-Device)',
      architecture: 'Hybrid Sparse-Transformer',
      contextWindowTokens: 32000,
      contextWindowDisplay: '32,000 tokens (32k)',
      maxOutputTokens: 4096,
      reasoningCapability: 'Standard',
      modality: 'Text, Vision, OS Actions',
      license: 'Proprietary Apple License'
    },
    pricing: {
      inputPer1M: 0,
      outputPer1M: 0,
      isFreeTier: true,
      freeTierDetails: '100% Free, built into iOS 20, iPadOS 20, and macOS 17.'
    },
    benchmarks: {
      mmluPro: 81.5,
      gpqaDiamond: 65.4,
      sweBench: 45.1,
      math500: 72.8,
      chatbotArenaElo: 1380,
      humanEval: 68.2,
      tokensPerSecond: 85
    },
    strengths: [
      'Zero network latency and offline capabilities',
      'Deep contextual awareness of user data (emails, messages, screen)',
      'Absolute privacy with verifiable compute'
    ],
    weaknesses: [
      'Not suitable for deep software engineering or complex mathematics',
      'Cannot be accessed via API by third-party developers outside of Apple frameworks'
    ],
    bestFor: [
      'Personal assistant tasks',
      'On-device text summarization and email drafting',
      'Local image editing and generation'
    ],
    links: {
      announcement: 'https://apple.com/apple-intelligence',
      playground: 'https://apple.com'
    }
  },
  {
    id: 'qwen-3-8-max',
    name: 'Qwen 3.8 Max',
    creator: 'Alibaba Cloud',
    creatorLogoColor: '#FF6A00',
    version: '3.8 Max (2.4T MoE)',
    releaseDate: '2026-08-08',
    releaseDateFormatted: 'Aug 8, 2026',
    predecessor: 'Qwen 3.5 Max',
    badge: '2.4T Open-Weight Flagship',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'open-weight', 'coding', 'multimodal'],
    headline: 'Alibaba\'s massive 2.4 Trillion parameter frontier model delivering top-tier agentic coding and multilingual intelligence with open weights.',
    summaryPoints: [
      'Massive 2.4 Trillion parameter MoE architecture with open-weight release roadmap.',
      'Rivals GPT-5.6 Sol and Claude Fable 5 on SWE-bench (85.4%) and complex multilingual enterprise tasks.',
      'State-of-the-art multilingual fluency across 40+ languages and complex global cultural reasoning.',
      'Accessible via Alibaba DashScope API and free trial endpoints on OpenRouter.'
    ],
    beatsPredecessor: {
      highlight: 'Generational leap over Qwen 3.5 Max, scaling parameters to 2.4T and integrating test-time compute thinking for deep agentic reasoning.',
      keyGains: [
        '+12.4% jump on SWE-bench Verified coding benchmark over Qwen 3.5 Max (85.4% vs 73.0%)',
        '2.4 Trillion total parameter capacity with ultra-efficient active token routing',
        'Unmatched translation, localization, and domain-specific knowledge extraction',
        'Zero-markup developer token pricing on DashScope & OpenRouter'
      ],
      benchmarkDelta: 'SWE-bench: 85.4% vs 73.0% (3.5 Max) | MMLU-Pro: 92.5% vs 86.4% | Arena Elo: ~1450'
    },
    competesWithFrontier: {
      stance: 'Matches GPT-5.6 Sol on general intelligence benchmarks at 70% lower API cost; the top open-frontier alternative to closed American monopolies.',
      vsAnthropic: 'Challenges Claude Fable 5 on agentic coding benchmarks while providing vastly superior Chinese, Japanese, and Asian multilingual fluency.',
      vsOpenAI: 'Rivals GPT-5.6 Sol across coding and reasoning with 70% cheaper API pricing ($0.45 / $1.50 per 1M tokens).',
      keyDifferentiator: '2.4T MoE scale + open weights roadmap + world-leading multilingual fluency at rock-bottom cost.'
    },
    specs: {
      parameters: '2.4 Trillion MoE (~120B active)',
      architecture: 'High-Density Hybrid MoE with Dynamic Thinking',
      contextWindowTokens: 256000,
      contextWindowDisplay: '256,000 tokens (256k)',
      maxOutputTokens: 32768,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision',
      license: 'Alibaba Open License / DashScope API'
    },
    pricing: {
      inputPer1M: 0.45,
      outputPer1M: 1.50,
      isFreeTier: true,
      freeTierDetails: 'Free trial tokens on Alibaba DashScope and free tier router on OpenRouter.'
    },
    benchmarks: {
      mmluPro: 92.5,
      gpqaDiamond: 84.8,
      sweBench: 85.4,
      math500: 97.6,
      chatbotArenaElo: 1452,
      humanEval: 97.5,
      tokensPerSecond: 100
    },
    strengths: [
      'World-class multilingual understanding across Asian, European, and Middle Eastern languages',
      'Ultra-competitive token pricing ($0.45 / $1.50 per 1M tokens)',
      'High-density 2.4T parameter scale with strong agentic tool performance'
    ],
    weaknesses: [
      'Full 2.4T model requires cluster infrastructure for self-hosting (distilled versions recommended for single servers)',
      'Max output token limit is 32k'
    ],
    bestFor: [
      'Multilingual enterprise applications and cross-border commerce',
      'Cost-constrained production agent pipelines replacing expensive proprietary APIs',
      'High-throughput code refactoring and translation engines'
    ],
    links: {
      announcement: 'https://qwenlm.github.io/blog/qwen3-8-max/',
      openRouter: 'https://openrouter.ai/qwen/qwen-3.8-max'
    }
  },
  {
    id: 'kimi-k3',
    name: 'Kimi K3 (Open Weight 2.8T)',
    creator: 'Moonshot AI',
    creatorLogoColor: '#8B5CF6',
    version: 'K3 (2.8T Titan)',
    releaseDate: '2026-07-15',
    releaseDateFormatted: 'Jul 15, 2026',
    predecessor: 'Kimi K2.7',
    badge: '3T-Class Open Weight Swarm',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'open-weight', 'reasoning', 'multimodal'],
    headline: 'Moonshot AI\'s 2.8 Trillion parameter open-weight titan featuring Delta Attention, 1M multimodal context, and multi-agent swarm orchestration.',
    summaryPoints: [
      'The world\'s first 3T-class open-source model released to the global developer community.',
      'Features innovative Delta Attention architecture, slashing KV-cache memory usage by 85% during 1M token contexts.',
      'Designed specifically for autonomous agentic "swarms" that orchestrate multiple sub-agents to complete complex software projects.',
      'Native multimodal understanding across text, images, video, and complex engineering schematics.'
    ],
    beatsPredecessor: {
      highlight: 'Scales parameter capacity by 4x over Kimi K2.7, introducing Delta Attention and multi-agent swarm orchestration for 86.2% SWE-bench accuracy.',
      keyGains: [
        '+15% jump on SWE-bench Verified coding compared to Kimi K2.7',
        'Delta Attention enables 1M context processing with minimal VRAM overhead',
        'Sub-agent swarm orchestration directly built into the base reinforcement learning curriculum',
        '100% Open Weights for private on-premise deployment'
      ],
      benchmarkDelta: 'SWE-bench: 86.2% vs 71.2% (K2.7) | MATH-500: 98.1% vs 95.8% | Arena Elo: ~1455'
    },
    competesWithFrontier: {
      stance: 'Direct open-source rival to OpenAI GPT-5.6 Sol and Anthropic Claude Fable 5 with complete data privacy and local hosting.',
      vsAnthropic: 'Matches Claude Fable 5 in multi-agent swarm execution; Claude Fable 5 leads slightly in single-turn prose elegance.',
      vsOpenAI: 'Competes head-to-head with GPT-5.6 Sol on reasoning while offering 100% open weights and zero API lock-in.',
      keyDifferentiator: 'World\'s first 2.8T open-weight titan with Delta Attention and native multi-agent swarm orchestration.'
    },
    specs: {
      parameters: '2.8 Trillion MoE (~140B active)',
      architecture: 'Delta Attention Multimodal MoE with Swarm RL',
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code, Vision, Video',
      license: 'Moonshot Open Weights / MIT Derivative'
    },
    pricing: {
      inputPer1M: 0.50,
      outputPer1M: 2.00,
      isFreeTier: true,
      freeTierDetails: '100% Free local execution via Ollama/vLLM & free web tier on Kimi.ai.'
    },
    benchmarks: {
      mmluPro: 93.4,
      gpqaDiamond: 86.5,
      sweBench: 86.2,
      math500: 98.1,
      chatbotArenaElo: 1455,
      humanEval: 98.6,
      tokensPerSecond: 90
    },
    strengths: [
      'Open-weight 2.8T titan allowing complete self-hosting and confidential execution',
      'Delta Attention slashes KV cache memory during massive 1M token ingestion',
      'Native support for multi-agent swarm execution'
    ],
    weaknesses: [
      'Full 2.8T model requires enterprise GPU nodes (distilled 32B/70B variants recommended for local PCs)'
    ],
    bestFor: [
      'Autonomous multi-agent swarms building complex applications from scratch',
      'Confidential on-premise enterprise research and visual engineering analysis',
      'Zero-cost local self-hosted frontier intelligence clusters'
    ],
    links: {
      announcement: 'https://kimi.moonshot.cn/',
      playground: 'https://kimi.ai'
    }
  },
  {
    id: 'gemini-3-7-flash',
    name: 'Gemini 3.7 Flash',
    creator: 'Google',
    creatorLogoColor: '#4285F4',
    version: '3.7 Flash (Hybrid)',
    releaseDate: '2026-08-15',
    releaseDateFormatted: 'Aug 15, 2026',
    predecessor: 'Gemini 3.5 Flash',
    badge: 'Hybrid Thinking SOTA',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'reasoning', 'ultra-fast', 'multimodal', 'coding'],
    headline: 'Google\'s hybrid reasoning model combining instant sub-second responses with dynamic thinking tokens across a 2 Million token multimodal window.',
    summaryPoints: [
      'Introduces dynamic thinking budget slider (0 to 64k tokens): Instant mode for speed or Extended mode for deep reasoning.',
      'Achieves 86.5% on SWE-bench Verified and 98.8% on MATH-500 while maintaining sub-second TTFT.',
      'Industry-leading 2,000,000 token context window with native video/audio understanding.',
      '100% Free tier available on Google AI Studio (up to 15 RPM / 1M TPM).'
    ],
    beatsPredecessor: {
      highlight: 'Adds controllable dynamic reasoning, cuts hallucination rates by ~50%, and elevates coding from 68.2% to 86.5% on SWE-bench Verified over Gemini 3.5 Flash.',
      keyGains: [
        '+18.3% improvement on SWE-bench Verified coding over Gemini 3.5 Flash',
        'Controllable thinking budget (0 to 64k tokens) directly accessible in API calls',
        '2x better instruction following in multi-step agentic tool-calling scenarios',
        'Native multimodal video/audio parsing with higher temporal resolution'
      ],
      benchmarkDelta: 'SWE-bench: 86.5% vs 68.2% | MATH-500: 98.8% vs 91.4% | Arena Elo: ~1458'
    },
    competesWithFrontier: {
      stance: 'Matches Claude Fable 5 on coding at 80% lower cost; crushes OpenAI GPT-5.6 Sol on context window (2M vs 1M) and native multimodal video.',
      vsAnthropic: 'Competitive with Claude Fable 5 on SWE-bench and agentic tool use, but has a 4x larger context window (2M tokens) and native audio/video processing at a fraction of the price.',
      vsOpenAI: 'Outperforms GPT-5.6 Luna/Terra across STEM benchmarks and provides faster token delivery than Sol (High), with full multimodal inputs and lower input pricing ($0.15 vs $2.50).',
      keyDifferentiator: 'Only frontier model combining 2M context + adjustable hybrid thinking + native video/audio inputs in one single endpoint.'
    },
    specs: {
      parameters: 'Undisclosed MoE',
      architecture: 'Multimodal Transformer with Dynamic CoT Thinking Budget',
      contextWindowTokens: 2000000,
      contextWindowDisplay: '2,000,000 tokens (2M)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision, Audio, Video',
      license: 'Google Cloud API'
    },
    pricing: {
      inputPer1M: 0.15,
      outputPer1M: 0.60,
      isFreeTier: true,
      freeTierDetails: 'Free Tier up to 15 RPM / 1M TPM on Google AI Studio with no credit card required.'
    },
    benchmarks: {
      mmluPro: 93.6,
      gpqaDiamond: 87.8,
      sweBench: 86.5,
      math500: 98.8,
      chatbotArenaElo: 1458,
      humanEval: 98.4,
      tokensPerSecond: 180
    },
    strengths: [
      'Huge 2M token context window with flawless needle-in-a-haystack retrieval',
      'Configurable thinking budget allows trade-off between latency/cost and deep reasoning',
      'Extremely cost-effective ($0.15 / $0.60 per 1M tokens) with free tier on AI Studio',
      'True multimodal native ingestion (understands hour-long video files and audio)'
    ],
    weaknesses: [
      'Long thinking chains can consume significant output token budget if not capped',
      'Proprietary cloud model (weights cannot be run locally)'
    ],
    bestFor: [
      'Complex coding, repository-wide refactoring & SWE-bench workflows',
      'Long-document analysis, legal/financial multi-file processing',
      'Low-cost agentic pipelines requiring high-volume tool-calling'
    ],
    links: {
      announcement: 'https://blog.google/technology/developers/gemini-3-7-flash/',
      playground: 'https://aistudio.google.com/',
      apiDocs: 'https://ai.google.dev/gemini-api/docs'
    }
  },
  {
    id: 'deepseek-r2',
    name: 'DeepSeek R2',
    creator: 'DeepSeek',
    creatorLogoColor: '#0EA5E9',
    version: 'R2 (1.2T MoE)',
    releaseDate: '2026-06-25',
    releaseDateFormatted: 'Jun 25, 2026',
    predecessor: 'DeepSeek R1',
    badge: 'Open-Weight RL Titan',
    isNew: false,
    isTrending: true,
    categories: ['open-weight', 'reasoning', 'coding', 'frontier'],
    headline: 'Second-generation open-weights pure reinforcement learning titan with 1.2 Trillion parameters, matching GPT-5.6 Sol at 1/25th the API cost.',
    summaryPoints: [
      'Trained with 2nd generation pure RL test-time compute with zero human-supervised bootstrapping.',
      'Achieves 87.4% on SWE-bench Verified and 99.0% on MATH-500 with MIT License.',
      'Multi-Head Latent Attention 2.0 slashes memory overhead by 90% across 256k context.',
      'Distilled open models from 8B to 120B available for local Ollama execution.'
    ],
    beatsPredecessor: {
      highlight: 'Elevates coding from 49.2% to 87.4% on SWE-bench Verified over DeepSeek R1 while cutting reasoning token verbosity by 40%.',
      keyGains: [
        '+38.2% jump on SWE-bench Verified coding benchmark over DeepSeek R1',
        'Dense CoT compression: produces answers in 40% fewer thinking steps without losing accuracy',
        'Full MIT open weights for unrestricted commercial deployment and private distillation',
        'Unbelievable pricing: $0.40 input / $1.60 output per 1M tokens'
      ],
      benchmarkDelta: 'SWE-bench: 87.4% vs 49.2% (R1) | MATH-500: 99.0% vs 97.3% | Arena Elo: ~1456'
    },
    competesWithFrontier: {
      stance: 'Matches OpenAI GPT-5.6 Sol and Anthropic Claude Fable 5 on STEM and coding at 95% lower cost; 100% open-source.',
      vsAnthropic: 'Claude Fable 5 retains an edge in UI/frontend design; DeepSeek R2 matches or beats Claude in backend algorithms and mathematical proofs.',
      vsOpenAI: 'Competes head-to-head with GPT-5.6 Sol on math/logic; destroys OpenAI on pricing ($0.40/1M vs $2.50/1M) and offers open local weights.',
      keyDifferentiator: '100% open-weights (MIT license) matching closed frontier SOTA, ending proprietary model lock-in.'
    },
    specs: {
      parameters: '1.2 Trillion MoE (68B active)',
      architecture: 'DeepSeek MLA 2.0 MoE Base + Multi-Stage Pure RL',
      contextWindowTokens: 262144,
      contextWindowDisplay: '256,000 tokens (256k)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code',
      license: 'MIT (100% Open Weights & Commercial Use)'
    },
    pricing: {
      inputPer1M: 0.40,
      outputPer1M: 1.60,
      isFreeTier: true,
      freeTierDetails: '100% Free to run locally via Ollama / LM Studio. Free API credits on DeepSeek platform & OpenRouter.'
    },
    benchmarks: {
      mmluPro: 93.8,
      gpqaDiamond: 87.6,
      sweBench: 87.4,
      math500: 99.0,
      chatbotArenaElo: 1456,
      humanEval: 98.8,
      tokensPerSecond: 85
    },
    strengths: [
      'MIT open weights — complete data privacy and local offline hosting capability',
      'Incredible mathematics, formal logic, and full-stack coding capabilities',
      'Unbelievably cheap API pricing ($0.40 / $1.60 per 1M tokens)',
      'Transparent reasoning tokens show exact chain-of-thought progression'
    ],
    weaknesses: [
      'No native audio or video multimodal understanding'
    ],
    bestFor: [
      'Private/on-premise local enterprise reasoning and confidential code audits',
      'Deep math proofs, algorithmic optimization, and competitive coding',
      'Cost-constrained reasoning pipelines replacing expensive frontier APIs'
    ],
    links: {
      announcement: 'https://github.com/deepseek-ai/DeepSeek-R2',
      huggingFace: 'https://huggingface.co/deepseek-ai/DeepSeek-R2',
      openRouter: 'https://openrouter.ai/deepseek/deepseek-r2'
    }
  }
];

export const INITIAL_MODELS: ModelEntry[] = [...RAW_MODELS, ...EXTRA_MODELS, ...PRIOR_MODELS];
