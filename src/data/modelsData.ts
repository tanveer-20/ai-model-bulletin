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
    releaseDate: '2026-07-09',
    releaseDateFormatted: 'Jul 9, 2026',
    predecessor: 'GPT-5.5 Terra',
    badge: 'Frontier SOTA Titan',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'reasoning', 'coding', 'multimodal'],
    headline: 'OpenAI\'s flagship high-intelligence model built for multi-day autonomous agents, scientific research, and Ultrafast Cerebras inference.',
    summaryPoints: [
      'Top-tier tier of the GPT-5.6 family (Sol, Terra, Luna) offering deep test-time compute scaling.',
      'Scores 64.6% on SWE-bench Pro and 94.6% on GPQA Diamond, according to OpenAI.',
      'Features "Ultrafast Sol" mode running on dedicated wafer-scale clusters generating 400+ tokens/second.',
      'Autonomous multi-turn agent stamina capable of running 48+ hour coding and refactoring jobs without human loop.'
    ],
    beatsPredecessor: {
      highlight: 'Generational leap over GPT-5.5: 64.6% on SWE-bench Pro, 94.6% on GPQA Diamond, and native tool orchestration across terminals, browsers, and codebases.',
      keyGains: [
        '+6.0 points on SWE-bench Pro over GPT-5.5 (64.6% vs 58.6%)',
        'An "ultra" mode that runs subagents in parallel to accelerate long workflows',
        'Seamless memory persistence across weeks of developer conversations',
        'Tiered token compute budget allows fine-grained cost control per task'
      ],
      benchmarkDelta: 'SWE-bench Pro: 64.6% vs 58.6% (GPT-5.5) | GPQA Diamond: 94.6% vs 93.6%'
    },
    competesWithFrontier: {
      stance: 'The reigning American frontier standard; competes directly with Anthropic Claude Fable 5 on autonomous coding and agentic stamina.',
      vsAnthropic: 'Rivals Claude Fable 5 in deep reasoning; Claude Fable 5 maintains higher aesthetic taste and cleaner git diffs, while GPT-5.6 Sol wins in mathematical proofs and Ultrafast throughput.',
      vsOpenAI: 'Flagship replacement for older GPT-4o / o1 / o3 models; 10x more reliable in recursive agentic workflows.',
      keyDifferentiator: 'STEM problem solving on a Cerebras deployment that OpenAI says reaches up to 750 tokens per second for selected customers.'
    },
    specs: {
      parameters: 'Undisclosed Multi-Trillion MoE',
      architecture: 'Test-Time Scaling Transformer with Adaptive Agentic Budget',
      contextWindowTokens: 1050000,
      contextWindowDisplay: '1,050,000 tokens (1.05M)',
      maxOutputTokens: 128000,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision, Audio, Video',
      license: 'OpenAI Commercial API / ChatGPT Pro'
    },
    pricing: {
      inputPer1M: 4.00,
      outputPer1M: 20.00,
      isFreeTier: false,
      freeTierDetails: 'Paid API — Sol needs a paid ChatGPT plan; the Free and Go tiers get Terra'
    },
    benchmarks: {
      gpqaDiamond: 94.6,
      sweBench: 64.6,
      sweBenchVariant: 'Pro'
    },
    strengths: [
      'Highest raw STEM, mathematics, and Olympiad benchmark scores on earth',
      'Runs on Cerebras hardware; OpenAI reports up to 750 tokens per second for selected customers',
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
    releaseDate: '2026-06-09',
    releaseDateFormatted: 'Jun 9, 2026',
    predecessor: 'Claude Fable 4.5',
    badge: 'Mythos-Class Agentic SOTA',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'reasoning', 'coding', 'multimodal'],
    headline: 'Anthropic\'s Mythos-class autonomous flagship engineered specifically for proactive, multi-day self-directed coding and architectural execution.',
    summaryPoints: [
      'Pioneers proactive autonomous agent sessions: independently investigates bugs, plans architectures, tests, and verifies across multi-day loops.',
      'Scores 95% on SWE-bench Verified and 94.1% on GPQA Diamond, according to Anthropic.',
      'Deeply integrated with Claude Code 2.0 CLI and autonomous desktop Computer Use.',
      'Specialized low-restriction research edition (Claude Mythos 5) deployed under Project Glasswing.'
    ],
    beatsPredecessor: {
      highlight: 'Massive upgrade over Claude Fable 4.5: introduces true multi-day agentic stamina, eliminating looping bugs and context drift in large projects.',
      keyGains: [
        'A clear gain on SWE-bench Verified over Anthropic\'s previous generation (95%)',
        'Autonomous self-directed test suite creation and self-healing verification loops',
        'Controllable continuous thinking budget up to 256k tokens per turn',
        'Exceptional human-grade software architecture blueprints with zero boilerplate'
      ],
      benchmarkDelta: 'SWE-bench Verified: 95% | GPQA Diamond: 94.1%'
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
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 128000,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision',
      license: 'Anthropic Commercial API'
    },
    pricing: {
      inputPer1M: 10.00,
      outputPer1M: 50.00,
      isFreeTier: false,
      freeTierDetails: 'Usage credits only — Fable 5 left the subscription plans on 2026-06-23'
    },
    benchmarks: {
      gpqaDiamond: 94.1,
      sweBench: 95,
      sweBenchVariant: 'Verified'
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
    releaseDate: '2026-08-12',
    releaseDateFormatted: 'Aug 12, 2026',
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
      'Rivals GPT-5.6 Sol and Claude Fable 5 on live search and real-time data.'
    ],
    beatsPredecessor: {
      highlight: 'Generational leap over Grok 4.5 in agentic stamina, with DeepSearch 3.0 resolving live sources in parallel.',
      keyGains: [
        'DeepSearch 3.0 resolves live sources in parallel',
        'DeepSearch 3.0 recursively queries and verifies hundreds of live sources in parallel',
        'Native tool integration into Cursor and GitHub Copilot with sub-second autocomplete',
        'Rigorous mathematical logic and Olympiad proof deduction'
      ],
      benchmarkDelta: 'No benchmark scores are published for this release.'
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
      contextWindowTokens: 500000,
      contextWindowDisplay: '500,000 tokens (500k)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code, Vision',
      license: 'xAI API / SuperGrok'
    },
    pricing: {
      inputPer1M: 2.00,
      outputPer1M: 6.00,
      isFreeTier: false,
      freeTierDetails: 'Included with SuperGrok subscription; pay-per-token API on xAI console.'
    },
    benchmarks: {

    },
    strengths: [
      'World-class real-time information retrieval via DeepSearch and live telemetry',
      'Exceptional math/physics Olympiad deduction and high-speed terminal coding',
      'High agentic stamina in Cursor and Copilot integration'
    ],
    weaknesses: [
      'No permanent free developer API tier',
      'A 500k context window is smaller than the 1M windows at the frontier'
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
    releaseDate: '2026-08-05',
    releaseDateFormatted: 'Aug 5, 2026',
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
        'Open weights, with no vendor API lock-in',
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
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Standard',
      modality: 'Text, Code, Vision, Audio, Video, 3D',
      license: 'Meta Llama Community License'
    },
    pricing: {
      inputPer1M: 1.25,
      outputPer1M: 4.25,
      isFreeTier: false,
      freeTierDetails: 'Paid API — the Meta Model API is not free'
    },
    benchmarks: {

    },
    strengths: [
      'Unrestricted open-weight multimodal capabilities (Video, 3D, Vision)',
      'Unmatched creative writing, frontend UI generation, and spatial awareness',
      'Throughput is a third-party measurement; no first-party figure is published'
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
    name: 'Mistral Large 3',
    creator: 'Mistral AI',
    creatorLogoColor: '#F25C19',
    version: '3.0 (Large)',
    releaseDate: '2025-12-02',
    releaseDateFormatted: 'Dec 2, 2025',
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
        'A balance of price and capability in the open-weight line',
        'Deep reasoning tokens for mathematical problem solving',
        'Native function calling and structured output'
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
      inputPer1M: 0.50,
      outputPer1M: 1.50,
      isFreeTier: false,
      freeTierDetails: 'Requires La Plateforme API account.'
    },
    benchmarks: {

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
    name: 'Apple Foundation Models (next generation)',
    creator: 'Apple',
    creatorLogoColor: '#000000',
    version: 'Foundation 2',
    releaseDate: '2026-06-08',
    releaseDateFormatted: 'Jun 8, 2026',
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
      inputPer1M: 0.00,
      outputPer1M: 0.00,
      isFreeTier: true,
      freeTierDetails: 'Free on Apple devices'
    },
    benchmarks: {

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
    releaseDate: '2026-08-03',
    releaseDateFormatted: 'Aug 3, 2026',
    predecessor: 'Qwen 3.5 Max',
    badge: '2.4T Open-Weight Flagship',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'open-weight', 'coding', 'multimodal'],
    headline: 'Alibaba\'s massive 2.4 Trillion parameter frontier model delivering top-tier agentic coding and multilingual intelligence with open weights.',
    summaryPoints: [
      'Massive 2.4 Trillion parameter MoE architecture with open-weight release roadmap.',
      'A strong open-weight option for complex multilingual enterprise tasks.',
      'State-of-the-art multilingual fluency across 40+ languages and complex global cultural reasoning.',
      'Accessible via Alibaba DashScope API and free trial endpoints on OpenRouter.'
    ],
    beatsPredecessor: {
      highlight: 'Generational leap over Qwen 3.5 Max, scaling parameters to 2.4T and integrating test-time compute thinking for deep agentic reasoning.',
      keyGains: [
        'Released after Qwen 3.5 Max, with a larger context window',
        '2.4 Trillion total parameter capacity with ultra-efficient active token routing',
        'Unmatched translation, localization, and domain-specific knowledge extraction',
        'Zero-markup developer token pricing on DashScope & OpenRouter'
      ],
      benchmarkDelta: 'SWE-bench: 85.4% vs 73.0% (3.5 Max) | MMLU-Pro: 92.5% vs 86.4% | Arena Elo: ~1450'
    },
    competesWithFrontier: {
      stance: 'An open-weight alternative to the closed frontier, at $2.00 / $6.00 per 1M tokens.',
      vsAnthropic: 'Challenges Claude Fable 5 on agentic coding benchmarks while providing vastly superior Chinese, Japanese, and Asian multilingual fluency.',
      vsOpenAI: 'Competes with GPT-5.6 Sol across coding and reasoning at $2.00 / $6.00 per 1M tokens.',
      keyDifferentiator: '2.4T MoE scale + open weights roadmap + world-leading multilingual fluency at rock-bottom cost.'
    },
    specs: {
      parameters: '2.4 Trillion MoE (~120B active)',
      architecture: 'High-Density Hybrid MoE with Dynamic Thinking',
      contextWindowTokens: 1000000,
      contextWindowDisplay: '1,000,000 tokens (1M)',
      maxOutputTokens: 32768,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision',
      license: 'Alibaba Open License / DashScope API'
    },
    pricing: {
      inputPer1M: 2.00,
      outputPer1M: 6.00,
      isFreeTier: true,
      freeTierDetails: 'Free trial tokens on Alibaba DashScope and free tier router on OpenRouter.'
    },
    benchmarks: {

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
    releaseDate: '2026-07-16',
    releaseDateFormatted: 'Jul 16, 2026',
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
      highlight: 'Scales parameter capacity over Kimi K2.7, with Delta Attention and multi-agent swarm orchestration.',
      keyGains: [
        'Delta Attention cuts KV-cache memory use at long context',
        'Delta Attention enables 1M context processing with minimal VRAM overhead',
        'Sub-agent swarm orchestration directly built into the base reinforcement learning curriculum',
        '100% Open Weights for private on-premise deployment'
      ],
      benchmarkDelta: 'No benchmark scores are published for this release.'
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
      maxOutputTokens: 131072,
      reasoningCapability: 'Pure RL Reasoning',
      modality: 'Text, Code, Vision, Video',
      license: 'Moonshot Open Weights / MIT Derivative'
    },
    pricing: {
      inputPer1M: 3.00,
      outputPer1M: 15.00,
      isFreeTier: false,
      freeTierDetails: 'Paid API — a minimum $1 top-up is required'
    },
    benchmarks: {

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
    releaseDate: '2026-08-13',
    releaseDateFormatted: 'Aug 13, 2026',
    predecessor: 'Gemini 3.5 Flash',
    badge: 'Hybrid Thinking SOTA',
    isNew: true,
    isTrending: true,
    categories: ['frontier', 'reasoning', 'ultra-fast', 'multimodal', 'coding'],
    headline: 'Google\'s hybrid reasoning model combining instant sub-second responses with dynamic thinking tokens across a 2 Million token multimodal window.',
    summaryPoints: [
      'Introduces dynamic thinking budget slider (0 to 64k tokens): Instant mode for speed or Extended mode for deep reasoning.',
      'Fast, inexpensive and multimodal, with sub-second time to first token.',
      'Industry-leading 2,000,000 token context window with native video/audio understanding.',
      '100% Free tier available on Google AI Studio (up to 15 RPM / 1M TPM).'
    ],
    beatsPredecessor: {
      highlight: 'Adds controllable dynamic reasoning and a larger context window than Gemini 3.5 Flash.',
      keyGains: [
        'Controllable dynamic reasoning',
        'Controllable thinking budget (0 to 64k tokens) directly accessible in API calls',
        '2x better instruction following in multi-step agentic tool-calling scenarios',
        'Native multimodal video/audio parsing with higher temporal resolution'
      ],
      benchmarkDelta: 'No benchmark scores are published for this release.'
    },
    competesWithFrontier: {
      stance: 'Native multimodal video at $0.75 / $3.75 per 1M tokens, with a 1M context window.',
      vsAnthropic: 'Competitive with Claude Fable 5 on SWE-bench and agentic tool use, but has a 4x larger context window (2M tokens) and native audio/video processing at a fraction of the price.',
      vsOpenAI: 'Outperforms GPT-5.6 Luna/Terra across STEM benchmarks and provides faster token delivery than Sol (High), with full multimodal inputs and lower input pricing ($0.15 vs $2.50).',
      keyDifferentiator: 'Only frontier model combining 2M context + adjustable hybrid thinking + native video/audio inputs in one single endpoint.'
    },
    specs: {
      parameters: 'Undisclosed MoE',
      architecture: 'Multimodal Transformer with Dynamic CoT Thinking Budget',
      contextWindowTokens: 1048576,
      contextWindowDisplay: '1,048,576 tokens (1.05M)',
      maxOutputTokens: 65536,
      reasoningCapability: 'Thinking Slider',
      modality: 'Text, Code, Vision, Audio, Video',
      license: 'Google Cloud API'
    },
    pricing: {
      inputPer1M: 0.75,
      outputPer1M: 3.75,
      isFreeTier: true,
      freeTierDetails: 'Free Tier up to 15 RPM / 1M TPM on Google AI Studio with no credit card required.'
    },
    benchmarks: {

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
];

export const INITIAL_MODELS: ModelEntry[] = [...RAW_MODELS, ...EXTRA_MODELS, ...PRIOR_MODELS];
