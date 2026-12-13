import type { LiveNewsStory, OpenRouterLiveModel } from '../types/model';
import { fetchOpenRouterModels } from '../domain/ingest/fetch';
import type { WireFreshness } from '../domain/feed/liveWire';

/**
 * How fresh a reading is.
 *
 * `live`   — read from the source just now.
 * `sample` — the source could not be reached, so this is offline material.
 *
 * The distinction used to be invisible: a hard-coded list of stories was
 * rendered in exactly the same way as a live feed, and readers had no way to
 * tell them apart.
 *
 * The vocabulary lives in the domain layer; this alias keeps the service's
 * own name available to the components that import it.
 */
export type Freshness = WireFreshness;

export interface LiveResult<T> {
  data: T;
  freshness: Freshness;
  fetchedAt: string;
  /** Why the source could not be read, when it could not. */
  error?: string;
}

function live<T>(data: T): LiveResult<T> {
  return { data, freshness: 'live', fetchedAt: new Date().toISOString() };
}

function sample<T>(data: T, error: unknown): LiveResult<T> {
  return {
    data,
    freshness: 'sample',
    fetchedAt: new Date().toISOString(),
    error: error instanceof Error ? error.message : String(error),
  };
}

/**
 * Illustrative stories carry no age: "1 hour ago" on an entry that was
 * written into the bundle is a claim about the present that is not true.
 */
const asSampleStories = (stories: LiveNewsStory[]): LiveNewsStory[] =>
  stories.map((story) => ({ ...story, timeAgo: 'Sample entry' }));

const FALLBACK_NEWS: LiveNewsStory[] = [
  {
    id: 'hn-2026-meta-muse-wonder',
    title: 'Meta drops Muse Wonder: 1M context multimodal reasoning model rivaling Claude 3.7 & GPT-5',
    source: 'ai.meta.com',
    url: 'https://ai.meta.com/blog/meta-muse-wonder/',
    points: 4890,
    commentsCount: 2750,
    timeAgo: '1 hour ago',
    tag: 'Model Drop'
  },
  {
    id: 'hn-2026-1',
    title: 'Google releases Gemini 3.7 Flash with hybrid thinking slider and 2M context',
    source: 'blog.google',
    url: 'https://blog.google/technology/developers/gemini-3-7-flash/',
    points: 3420,
    commentsCount: 1850,
    timeAgo: '1 day ago',
    tag: 'Model Drop'
  },
  {
    id: 'hn-2026-2',
    title: 'xAI launches Grok 4.6 with DeepSearch 3.0 and Cursor integration',
    source: 'x.ai',
    url: 'https://x.ai/blog/grok-4',
    points: 2910,
    commentsCount: 1420,
    timeAgo: '6 days ago',
    tag: 'Model Drop'
  },
  {
    id: 'hn-2026-3',
    title: 'Alibaba releases Qwen 3.8 Max (2.4T MoE) with open weights roadmap',
    source: 'qwenlm.github.io',
    url: 'https://qwenlm.github.io/blog/qwen3-8-max/',
    points: 2680,
    commentsCount: 1340,
    timeAgo: '8 days ago',
    tag: 'Model Drop'
  },
  {
    id: 'hn-2026-4',
    title: 'OpenAI ships GPT-5.6 Sol with Cerebras Ultrafast mode at 400 tok/s',
    source: 'openai.com',
    url: 'https://openai.com/index/gpt-5-6/',
    points: 4150,
    commentsCount: 2340,
    timeAgo: '19 days ago',
    tag: 'Model Drop'
  },
  {
    id: 'hn-2026-5',
    title: 'Moonshot AI open-sources Kimi K3 (2.8T parameters) — largest open model ever',
    source: 'kimi.moonshot.cn',
    url: 'https://kimi.moonshot.cn/',
    points: 3780,
    commentsCount: 1960,
    timeAgo: '32 days ago',
    tag: 'Open Source'
  },
  {
    id: 'hn-2026-6',
    title: 'Anthropic unveils Claude Fable 5 Mythos-class for multi-day autonomous coding',
    source: 'anthropic.com',
    url: 'https://www.anthropic.com/news/claude-fable-5',
    points: 4520,
    commentsCount: 2580,
    timeAgo: '47 days ago',
    tag: 'Model Drop'
  },
  {
    id: 'hn-2026-7',
    title: 'DeepSeek R2 achieves 87.4% SWE-bench under MIT license at $0.40/1M tokens',
    source: 'github.com',
    url: 'https://github.com/deepseek-ai/DeepSeek-R2',
    points: 3950,
    commentsCount: 2100,
    timeAgo: '52 days ago',
    tag: 'Open Source'
  },
  {
    id: 'hn-2026-8',
    title: 'SWE-bench August 2026 leaderboard: Claude Fable 5 leads at 89.2%, GPT-5.6 Sol at 88.6%',
    source: 'swebench.com',
    url: 'https://www.swebench.com/',
    points: 1840,
    commentsCount: 920,
    timeAgo: '3 days ago',
    tag: 'Benchmark'
  },
  {
    id: 'hn-2026-9',
    title: 'Chatbot Arena August update: Claude Fable 5 reaches 1468 Elo, GPT-5.6 Sol at 1465',
    source: 'lmarena.ai',
    url: 'https://lmarena.ai/',
    points: 1560,
    commentsCount: 780,
    timeAgo: '5 days ago',
    tag: 'Benchmark'
  },
  {
    id: 'hn-2026-10',
    title: 'Delta Attention: How Kimi K3 processes 1M tokens with 85% less KV-cache memory',
    source: 'arxiv.org',
    url: 'https://arxiv.org/',
    points: 2240,
    commentsCount: 1100,
    timeAgo: '28 days ago',
    tag: 'Research'
  }
];

export async function fetchLiveAINews(): Promise<LiveResult<LiveNewsStory[]>> {
  try {
    const res = await fetch(
      'https://hn.algolia.com/api/v1/search_by_date?tags=story&query=LLM+OR+Gemini+OR+Claude+OR+DeepSeek+OR+OpenAI+OR+Qwen+OR+Grok+OR+GPT+OR+Kimi&hitsPerPage=20',
      { signal: AbortSignal.timeout(4000) }
    );
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();

    if (data.hits && data.hits.length > 0) {
      const items: LiveNewsStory[] = data.hits.map((hit: {
        objectID: string;
        title: string;
        url?: string;
        points?: number;
        num_comments?: number;
        created_at_i: number;
      }) => {
        const timeDiffMinutes = Math.floor((Date.now() / 1000 - hit.created_at_i) / 60);
        let timeAgo = `${timeDiffMinutes}m ago`;
        if (timeDiffMinutes > 60) {
          const hours = Math.floor(timeDiffMinutes / 60);
          timeAgo = hours >= 24 ? `${Math.floor(hours / 24)}d ago` : `${hours}h ago`;
        }

        let tag: LiveNewsStory['tag'] = 'Model Drop';
        const titleLower = (hit.title || '').toLowerCase();
        if (titleLower.includes('benchmark') || titleLower.includes('eval') || titleLower.includes('swe-bench')) {
          tag = 'Benchmark';
        } else if (titleLower.includes('open') || titleLower.includes('ollama') || titleLower.includes('weights')) {
          tag = 'Open Source';
        } else if (titleLower.includes('paper') || titleLower.includes('arxiv') || titleLower.includes('training')) {
          tag = 'Research';
        } else if (titleLower.includes('api') || titleLower.includes('pricing') || titleLower.includes('sdk')) {
          tag = 'Ecosystem';
        }

        let url = hit.url || `https://news.ycombinator.com/item?id=${hit.objectID}`;
        let source = 'news.ycombinator.com';
        try {
          if (hit.url) {
            source = new URL(hit.url).hostname.replace('www.', '');
          }
        } catch {
          // fallback source
        }

        return {
          id: hit.objectID,
          title: hit.title || 'AI Model Announcement',
          source,
          url,
          points: hit.points || 0,
          commentsCount: hit.num_comments || 0,
          timeAgo,
          tag
        };
      });
      return live(items);
    }

    return sample(asSampleStories(FALLBACK_NEWS), new Error('The feed returned no stories.'));
  } catch (err) {
    console.warn('Live news fetch fallback:', err);
    return sample(asSampleStories(FALLBACK_NEWS), err);
  }
}

const FALLBACK_OPENROUTER_MODELS: OpenRouterLiveModel[] = [
  {
    id: 'meta/muse-wonder',
    name: 'Meta: Muse Wonder',
    created: 1791807945,
    description: 'Meta flagship frontier reasoning model designed for complex agentic workflows, native 1M context, and omni-modal understanding across text, images, video, audio, and documents.',
    context_length: 1048576,
    architecture: { modality: 'text+image+video+audio+file->text', instruct_type: 'Reasoning Transformer' },
    pricing: { prompt: '0.000004', completion: '0.00002' },
    reasoning: { mandatory: true }
  },
  {
    id: 'anthropic/claude-haiku-5.5',
    name: 'Anthropic: Claude Haiku 5.5',
    created: Math.floor(Date.now() / 1000) - 86400 * 2,
    description: 'Anthropic lightweight frontier intelligence model with extreme speed and cost efficiency.',
    context_length: 200000,
    architecture: { modality: 'text+image->text', instruct_type: 'Transformer' },
    pricing: { prompt: '0.0000008', completion: '0.000004' }
  },
  {
    id: 'google/gemini-2.5-flash',
    name: 'Google: Gemini 2.5 Flash',
    created: Math.floor(Date.now() / 1000) - 86400 * 3,
    description: 'High-speed multimodal hybrid model with 1M native context window.',
    context_length: 1000000,
    architecture: { modality: 'text+image+video+audio->text', instruct_type: 'Transformer' },
    pricing: { prompt: '0.0000001', completion: '0.0000004' }
  },
  {
    id: 'deepseek/deepseek-v3',
    name: 'DeepSeek: DeepSeek-V3',
    created: Math.floor(Date.now() / 1000) - 86400 * 5,
    description: '671B sparse MoE model with outstanding code generation and reasoning benchmark scores.',
    context_length: 128000,
    architecture: { modality: 'text->text', instruct_type: 'MoE Transformer' },
    pricing: { prompt: '0.00000014', completion: '0.00000028' }
  },
  {
    id: 'deepseek/deepseek-r1',
    name: 'DeepSeek: DeepSeek-R1',
    created: Math.floor(Date.now() / 1000) - 86400 * 6,
    description: 'Pure reinforcement learning open-weights reasoning giant rivaling closed frontier models.',
    context_length: 128000,
    architecture: { modality: 'text->text', instruct_type: 'Reasoning MoE' },
    pricing: { prompt: '0.00000055', completion: '0.00000219' }
  },
  {
    id: 'meta-llama/llama-3.3-70b-instruct',
    name: 'Meta: Llama 3.3 70B Instruct',
    created: Math.floor(Date.now() / 1000) - 86400 * 8,
    description: 'Meta 70B parameter open-weights flagship delivering 405B-class performance at low cost.',
    context_length: 128000,
    architecture: { modality: 'text->text', instruct_type: 'Dense Transformer' },
    pricing: { prompt: '0.00000012', completion: '0.0000003' }
  },
  {
    id: 'qwen/qwen-2.5-coder-32b-instruct',
    name: 'Qwen: Qwen 2.5 Coder 32B Instruct',
    created: Math.floor(Date.now() / 1000) - 86400 * 10,
    description: 'Code-specialized open weights powerhouse matching previous generation frontier coding models.',
    context_length: 128000,
    architecture: { modality: 'text->text', instruct_type: 'Code Transformer' },
    pricing: { prompt: '0.00000007', completion: '0.00000016' }
  },
  {
    id: 'inclusionai/ling-3.1-flash',
    name: 'inclusionAI: Ling 3.1 Flash (Free)',
    created: Math.floor(Date.now() / 1000) - 86400 * 4,
    description: '100% Free live community endpoint for testing and lightweight chat.',
    context_length: 128000,
    architecture: { modality: 'text->text', instruct_type: 'Transformer' },
    pricing: { prompt: '0', completion: '0' }
  }
];

/**
 * The live model catalogue.
 *
 * The offline sample is returned *labelled as a sample*, so the interface can
 * say so. The catalogue sync itself uses the raw fetch, because a fallback
 * must never be written into the catalogue as though it were a reading.
 */
export async function fetchLiveOpenRouterModels(): Promise<LiveResult<OpenRouterLiveModel[]>> {
  try {
    const models = await fetchOpenRouterModels();
    return live(models as unknown as OpenRouterLiveModel[]);
  } catch (err) {
    console.warn('OpenRouter fetch fallback:', err);
    return sample(FALLBACK_OPENROUTER_MODELS, err);
  }
}

export async function fetchHuggingFaceTrending(): Promise<
  LiveResult<{ id: string; downloads: number; likes: number; lastModified: string }[]>
> {
  try {
    const res = await fetch('https://huggingface.co/api/models?sort=downloads&direction=-1&limit=15', {
      signal: AbortSignal.timeout(6000)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return live(data || []);
  } catch (err) {
    console.warn('Hugging Face trending fetch fallback:', err);
    return sample([], err);
  }
}
