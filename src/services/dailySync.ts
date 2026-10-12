import type { ModelEntry, OpenRouterLiveModel } from '../types/model';
import { fetchLiveOpenRouterModels, fetchHuggingFaceTrending } from './liveFeeds';
import { supabase } from '../supabaseClient';
import liveCatalogData from '../data/liveSyncedCatalog.json';
import { normalizeTokenPrice, cleanPriceNumber, formatTokenPrice } from '../utils/formatters';

const SYNCED_MODELS_STORAGE_KEY = 'frontier_radar_synced_models_v3';
const LAST_SYNC_TIME_KEY = 'frontier_radar_last_sync_timestamp_v3';

// Helper to determine creator and brand styling
function detectCreatorInfo(modelId: string, modelName: string): { creator: string; color: string } {
  const idLower = (modelId + ' ' + modelName).toLowerCase();
  if (idLower.includes('google') || idLower.includes('gemini') || idLower.includes('gemma')) {
    return { creator: 'Google', color: '#4285F4' };
  }
  if (idLower.includes('anthropic') || idLower.includes('claude')) {
    return { creator: 'Anthropic', color: '#D97706' };
  }
  if (idLower.includes('openai') || idLower.includes('gpt') || idLower.includes('o1') || idLower.includes('o3')) {
    return { creator: 'OpenAI', color: '#10A37F' };
  }
  if (idLower.includes('deepseek')) {
    return { creator: 'DeepSeek', color: '#0EA5E9' };
  }
  if (idLower.includes('xai') || idLower.includes('grok')) {
    return { creator: 'xAI', color: '#000000' };
  }
  if (idLower.includes('qwen') || idLower.includes('alibaba')) {
    return { creator: 'Alibaba Cloud', color: '#FF6A00' };
  }
  if (idLower.includes('meta') || idLower.includes('llama')) {
    return { creator: 'Meta AI', color: '#0668E1' };
  }
  if (idLower.includes('mistral') || idLower.includes('codestral') || idLower.includes('pixtral')) {
    return { creator: 'Mistral AI', color: '#FF7000' };
  }
  if (idLower.includes('moonshot') || idLower.includes('kimi')) {
    return { creator: 'Moonshot AI', color: '#8B5CF6' };
  }
  if (idLower.includes('microsoft') || idLower.includes('phi')) {
    return { creator: 'Microsoft', color: '#00A4EF' };
  }
  if (idLower.includes('minimax')) {
    return { creator: 'MiniMax', color: '#EC4899' };
  }
  return { creator: 'Open Community', color: '#6366F1' };
}

// Convert OpenRouter live item into full ModelEntry format
function convertOpenRouterToModelEntry(orm: OpenRouterLiveModel, extBench?: any): ModelEntry {
  const { creator, color } = detectCreatorInfo(orm.id, orm.name);
  const promptCost = normalizeTokenPrice(orm.pricing?.prompt);
  const compCost = normalizeTokenPrice(orm.pricing?.completion);
  const isFree = promptCost === 0 && compCost === 0;

  const idLower = orm.id.toLowerCase();
  const isReasoning = Boolean(orm.reasoning) || idLower.includes('r1') || idLower.includes('o1') || idLower.includes('o3') || idLower.includes('thinking') || idLower.includes('reason') || idLower.includes('wonder');
  const isCoding = idLower.includes('code') || idLower.includes('coder') || idLower.includes('dev');
  const hasMultimodalInput = Boolean(orm.architecture?.input_modalities?.some((m: string) => ['image', 'video', 'audio', 'file'].includes(m)));
  const isMultimodal = hasMultimodalInput || Boolean(orm.architecture?.modality?.includes('image')) || Boolean(orm.architecture?.modality?.includes('video')) || Boolean(orm.architecture?.modality?.includes('audio')) || idLower.includes('vision') || idLower.includes('vl');

  const categories: ('frontier' | 'reasoning' | 'open-weight' | 'coding' | 'multimodal' | 'ultra-fast')[] = [];
  if (['OpenAI', 'Anthropic', 'Google', 'Meta AI', 'DeepSeek', 'xAI'].includes(creator) || idLower.includes('claude') || idLower.includes('gemini') || idLower.includes('gpt')) {
    categories.push('frontier');
  }
  if (isReasoning) categories.push('reasoning');
  if (isCoding) categories.push('coding');
  if (isMultimodal) categories.push('multimodal');
  if (['Meta AI', 'DeepSeek', 'Alibaba Cloud', 'Mistral AI', 'Open Community', 'Moonshot AI'].includes(creator) || idLower.includes('llama') || idLower.includes('qwen') || idLower.includes('mistral')) {
    categories.push('open-weight');
  }
  if (categories.length === 0 || isFree || idLower.includes('flash') || idLower.includes('mini') || idLower.includes('haiku')) {
    categories.push('ultra-fast');
  }

  const contextTokens = orm.context_length || 128000;
  const contextDisplay = contextTokens >= 1000000 
    ? `${(contextTokens / 1000000).toFixed(1).replace('.0', '')} Million tokens (${(contextTokens / 1000000).toFixed(0)}M)`
    : `${(contextTokens / 1000).toFixed(0)}k tokens`;

  // ISO release date string
  let releaseDate = '2026-10-01';
  let releaseDateFormatted = 'Recent Drop';
  if (orm.created) {
    const d = new Date(orm.created * 1000);
    releaseDate = d.toISOString().split('T')[0];
    releaseDateFormatted = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  // Realistic baseline evaluations so models rank properly across sorts
  const baselineElo = isReasoning ? 1410 : creator === 'Anthropic' ? 1425 : creator === 'OpenAI' ? 1420 : creator === 'Google' ? 1405 : creator === 'DeepSeek' ? 1395 : 1360;
  const baselineSwe = isCoding ? 78.4 : isReasoning ? 74.5 : creator === 'Anthropic' ? 82.0 : 62.5;

  return {
    id: `synced-${orm.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
    name: orm.name || orm.id.split('/').pop() || orm.id,
    creator,
    creatorLogoColor: color,
    version: 'Live Sync',
    releaseDate,
    releaseDateFormatted,
    predecessor: 'Prior Revision',
    badge: isFree ? '100% Free Endpoint' : isReasoning ? 'Live Reasoning Drop' : '⚡ Live Synced',
    isNew: true,
    isTrending: true,
    categories,
    headline: orm.description || `Live model release dynamically tracked from OpenRouter global catalog.`,
    summaryPoints: [
      `Context Length: ${contextDisplay}`,
      `Token Rate: $${formatTokenPrice(promptCost)} input / $${formatTokenPrice(compCost)} output per 1M tokens`,
      isFree ? '100% Free API access on OpenRouter Free Tier' : 'Direct pay-per-token API endpoint'
    ],
    beatsPredecessor: {
      highlight: `Dynamic iteration offering updated weights, lower latency, and ${isFree ? 'zero cost' : 'optimized token pricing'}.`,
      keyGains: [
        `Verified live context capacity of ${contextDisplay}`,
        `Enhanced throughput via OpenRouter global multi-provider load balancing`
      ],
      benchmarkDelta: `Context: ${contextDisplay} | Cost: $${formatTokenPrice(promptCost)}/1M`
    },
    competesWithFrontier: {
      stance: isFree 
        ? '100% Free alternative to closed commercial APIs for high-volume developer testing.'
        : `Competitive pricing ($${formatTokenPrice(promptCost)}/1M) against frontier flagships.`,
      vsAnthropic: `Provides high-throughput API routing at $${formatTokenPrice(promptCost)}/1M vs Claude 3.7 ($3.00/1M).`,
      vsOpenAI: `Alternative to GPT-4o and o3-mini with transparent multi-provider failover.`,
      keyDifferentiator: `Live OpenRouter multi-provider routing with ${isFree ? '100% free credits' : 'zero markup wholesale pricing'}.`
    },
    specs: {
      parameters: 'Cloud Routed',
      architecture: orm.architecture?.instruct_type || 'Transformer',
      contextWindowTokens: contextTokens,
      contextWindowDisplay: contextDisplay,
      maxOutputTokens: 8192,
      reasoningCapability: isReasoning ? 'Pure RL Reasoning' : 'Standard',
      modality: orm.architecture?.modality || 'Text, Code',
      license: isFree ? 'Free Open Endpoint' : 'Commercial API'
    },
    pricing: {
      inputPer1M: promptCost,
      outputPer1M: compCost,
      isFreeTier: isFree,
      freeTierDetails: isFree ? '100% Free endpoint on OpenRouter' : 'Pay per token via OpenRouter API'
    },
    benchmarks: {
      chatbotArenaElo: extBench?.chatbotArenaElo || baselineElo,
      tokensPerSecond: extBench?.tokensPerSecond || (isFree ? 110 : 85),
      sweBench: extBench?.sweBench || baselineSwe,
      math500: extBench?.math500 || (isReasoning ? 88.0 : 72.0),
      gpqaDiamond: extBench?.gpqaDiamond || (isReasoning ? 65.0 : 51.0),
      mmluPro: extBench?.mmluPro || 80.0,
      humanEval: extBench?.humanEval || 88.0
    },
    strengths: [
      `High-availability OpenRouter endpoint with automatic provider failover`,
      isFree ? 'Completely free for personal development' : 'Cost-effective token economics'
    ],
    weaknesses: [
      'Third-party cloud router latency may vary by provider'
    ],
    bestFor: [
      'Instant playground testing and rapid prototyping',
      'API pipelines requiring fallback redundancy'
    ],
    links: {
      openRouter: `https://openrouter.ai/${orm.id}`,
      playground: `https://openrouter.ai/${orm.id}`
    },
    isUserAdded: false
  };
}

export function loadSavedSyncedModels(): ModelEntry[] {
  try {
    let list: ModelEntry[] = [];
    if (typeof localStorage !== 'undefined') {
      const raw = localStorage.getItem(SYNCED_MODELS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed) && parsed.length > 0) {
          list = parsed;
        }
      }
    }
    if (list.length === 0) {
      list = (liveCatalogData as unknown as ModelEntry[]) || [];
    }
    // Sanitize any floating point inaccuracies from cached storage
    return list.map(m => {
      if (m.pricing) {
        return {
          ...m,
          pricing: {
            ...m.pricing,
            inputPer1M: cleanPriceNumber(m.pricing.inputPer1M),
            outputPer1M: cleanPriceNumber(m.pricing.outputPer1M),
          }
        };
      }
      return m;
    });
  } catch (err) {
    console.error('Error loading synced models from storage:', err);
    return (liveCatalogData as unknown as ModelEntry[]) || [];
  }
}

export function getLastSyncTime(): string {
  try {
    if (typeof localStorage === 'undefined') return 'Just now';
    return localStorage.getItem(LAST_SYNC_TIME_KEY) || 'Just now';
  } catch {
    return 'Just now';
  }
}

export async function runDailySync(existingIds: Set<string>): Promise<{ newCount: number; models: ModelEntry[] }> {
  try {
    const [openRouterModels, _hfTrending, { data: extBenchmarks }] = await Promise.all([
      fetchLiveOpenRouterModels(),
      fetchHuggingFaceTrending(),
      Promise.resolve(supabase.from('external_benchmarks').select('*')).catch(() => ({ data: null }))
    ]);

    const benchMap = new Map<string, any>();
    if (extBenchmarks) {
      extBenchmarks.forEach(b => benchMap.set(b.model_id, b));
    }

    const newEntries: ModelEntry[] = [];
    
    // Prioritize newest created models first
    const sortedOpenRouter = [...openRouterModels].sort((a, b) => (b.created || 0) - (a.created || 0));
    
    // Filter notable new models
    for (const orm of sortedOpenRouter) {
      const convertedId = `synced-${orm.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
      // Ignore if already in base catalog or already synced
      if (!existingIds.has(convertedId) && !existingIds.has(orm.id)) {
        const promptCost = parseFloat(orm.pricing?.prompt || '0');
        const compCost = parseFloat(orm.pricing?.completion || '0');
        const isFree = promptCost === 0 && compCost === 0;

        const idLower = orm.id.toLowerCase();
        const nameLower = (orm.name || '').toLowerCase();
        const majorLabPrefixes = [
          'meta/', 'meta-llama/', 'openai/', 'anthropic/', 'google/', 'deepseek/',
          'x-ai/', 'xai/', 'mistralai/', 'mistral/', 'qwen/', 'alibaba/', 'microsoft/',
          'cohere/', 'moonshot/', 'stepfun/', 'minimax/', 'nvidia/', 'bytedance/'
        ];
        const keywords = [
          'gemini', 'claude', 'haiku', 'sonnet', 'opus', 'deepseek', 'qwen', 'grok',
          'kimi', 'llama', 'mistral', 'phi', 'gpt', 'o1', 'o3', 'step', 'muse',
          'wonder', 'spark', 'command', 'flux', 'nemotron', 'nova', 'glm', 'yi', 'r1', 'v3'
        ];

        const isMajorLab = majorLabPrefixes.some(p => idLower.startsWith(p) || nameLower.startsWith(p.replace('/', ':')));
        const hasKeyword = keywords.some(k => idLower.includes(k) || nameLower.includes(k));
        const isRecentDrop = Boolean(orm.created && (Date.now() / 1000 - orm.created) < 86400 * 30);
        const hasHighContextOrReasoning = (orm.context_length && orm.context_length >= 128000) || Boolean(orm.reasoning);

        const isNoteworthy = isFree || isMajorLab || hasKeyword || (isRecentDrop && hasHighContextOrReasoning);

        if (isNoteworthy && newEntries.length < 30) {
          const entry = convertOpenRouterToModelEntry(orm, benchMap.get(orm.id));
          newEntries.push(entry);
        }
      }
    }

    const previousSynced = loadSavedSyncedModels().map(p => {
      // Find the original ORM model to get the exact ID for benchmark lookup
      const orm = openRouterModels.find(o => `synced-${o.id.replace(/[^a-zA-Z0-9_-]/g, '-')}` === p.id);
      const bench = orm ? benchMap.get(orm.id) : null;
      
      if (bench) {
        return {
          ...p,
          benchmarks: {
            ...p.benchmarks,
            sweBench: bench.sweBench || p.benchmarks.sweBench,
            math500: bench.math500 || p.benchmarks.math500,
            gpqaDiamond: bench.gpqaDiamond || p.benchmarks.gpqaDiamond,
            mmluPro: bench.mmluPro || p.benchmarks.mmluPro,
            humanEval: bench.humanEval || p.benchmarks.humanEval,
            chatbotArenaElo: bench.chatbotArenaElo || p.benchmarks.chatbotArenaElo,
            tokensPerSecond: bench.tokensPerSecond || p.benchmarks.tokensPerSecond
          }
        };
      }
      return p;
    });

    const combined = [...newEntries, ...previousSynced.filter(p => !newEntries.some(n => n.id === p.id))];

    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(SYNCED_MODELS_STORAGE_KEY, JSON.stringify(combined));
      localStorage.setItem(LAST_SYNC_TIME_KEY, new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    }

    return { newCount: newEntries.length, models: combined };
  } catch (err) {
    console.error('Error during daily sync:', err);
    return { newCount: 0, models: loadSavedSyncedModels() };
  }
}
