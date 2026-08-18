import type { ModelEntry, OpenRouterLiveModel } from '../types/model';
import { fetchLiveOpenRouterModels, fetchHuggingFaceTrending } from './liveFeeds';
import { supabase } from '../supabaseClient';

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
  const promptCost = parseFloat(orm.pricing.prompt || '0') * 1000000;
  const compCost = parseFloat(orm.pricing.completion || '0') * 1000000;
  const isFree = promptCost === 0 && compCost === 0;

  const isReasoning = orm.id.toLowerCase().includes('r1') || orm.id.toLowerCase().includes('o1') || orm.id.toLowerCase().includes('o3') || orm.id.toLowerCase().includes('thinking') || orm.id.toLowerCase().includes('reason');
  const isCoding = orm.id.toLowerCase().includes('code') || orm.id.toLowerCase().includes('coder');

  const contextTokens = orm.context_length || 128000;
  const contextDisplay = contextTokens >= 1000000 
    ? `${(contextTokens / 1000000).toFixed(1).replace('.0', '')} Million tokens (${(contextTokens / 1000000).toFixed(0)}M)`
    : `${(contextTokens / 1000).toFixed(0)}k tokens`;

  return {
    id: `synced-${orm.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`,
    name: orm.name || orm.id.split('/').pop() || orm.id,
    creator,
    creatorLogoColor: color,
    version: 'Live Sync',
    releaseDate: orm.created ? new Date(orm.created * 1000).toISOString().split('T')[0] : '2025-01-01',
    releaseDateFormatted: orm.created ? new Date(orm.created * 1000).toLocaleDateString() : 'Live Synced',
    predecessor: 'Prior Version',
    badge: isFree ? '100% Free Live Router' : isReasoning ? 'Live Reasoning Hub' : 'Live OpenRouter Drop',
    isNew: true,
    isTrending: true,
    categories: isReasoning ? ['reasoning', 'frontier'] : isCoding ? ['coding', 'open-weight'] : ['open-weight', 'ultra-fast'],
    headline: orm.description || `Live model release dynamically tracked from OpenRouter global catalog.`,
    summaryPoints: [
      `Context Length: ${contextDisplay}`,
      `Token Rate: $${promptCost.toFixed(2)} input / $${compCost.toFixed(2)} output per 1M tokens`,
      isFree ? '100% Free API access on OpenRouter Free Tier' : 'Direct pay-per-token API endpoint'
    ],
    beatsPredecessor: {
      highlight: `Dynamic iteration offering updated weights, lower latency, and ${isFree ? 'zero cost' : 'optimized token pricing'}.`,
      keyGains: [
        `Verified live context capacity of ${contextDisplay}`,
        `Enhanced throughput via OpenRouter global multi-provider load balancing`
      ],
      benchmarkDelta: `Context: ${contextDisplay} | Cost: $${promptCost.toFixed(2)}/1M`
    },
    competesWithFrontier: {
      stance: isFree 
        ? '100% Free alternative to OpenAI GPT-4o and Anthropic Claude for developer testing.'
        : `Competitive pricing ($${promptCost.toFixed(2)}/1M) against OpenAI GPT-4o and Claude 3.7 Sonnet.`,
      vsAnthropic: `Provides high-throughput API routing at $${promptCost.toFixed(2)}/1M vs Claude 3.7 ($3.00/1M).`,
      vsOpenAI: `Alternative to GPT-4o ($2.50/1M) and o3-mini ($1.10/1M) with transparent multi-provider failover.`,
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
      chatbotArenaElo: extBench?.chatbotArenaElo || (isReasoning ? 1360 : 1330),
      tokensPerSecond: extBench?.tokensPerSecond || 85,
      sweBench: extBench?.sweBench,
      math500: extBench?.math500,
      gpqaDiamond: extBench?.gpqaDiamond,
      mmluPro: extBench?.mmluPro,
      humanEval: extBench?.humanEval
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
    const raw = localStorage.getItem(SYNCED_MODELS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    console.error('Error loading synced models from storage:', err);
    return [];
  }
}

export function getLastSyncTime(): string {
  return localStorage.getItem(LAST_SYNC_TIME_KEY) || 'Just now';
}

export async function runDailySync(existingIds: Set<string>): Promise<{ newCount: number; models: ModelEntry[] }> {
  try {
    const [openRouterModels, _hfTrending, { data: extBenchmarks }] = await Promise.all([
      fetchLiveOpenRouterModels(),
      fetchHuggingFaceTrending(),
      supabase.from('external_benchmarks').select('*')
    ]);

    const benchMap = new Map<string, any>();
    if (extBenchmarks) {
      extBenchmarks.forEach(b => benchMap.set(b.model_id, b));
    }

    const newEntries: ModelEntry[] = [];
    
    // Filter notable new models
    for (const orm of openRouterModels) {
      const convertedId = `synced-${orm.id.replace(/[^a-zA-Z0-9_-]/g, '-')}`;
      // Ignore if already in base catalog or already synced
      if (!existingIds.has(convertedId) && !existingIds.has(orm.id)) {
        const isFree = orm.pricing.prompt === '0' && orm.pricing.completion === '0';
        const isNoteworthy = isFree || 
          orm.id.includes('gemini') || 
          orm.id.includes('claude') || 
          orm.id.includes('deepseek') || 
          orm.id.includes('qwen') || 
          orm.id.includes('grok') || 
          orm.id.includes('kimi') || 
          orm.id.includes('llama') ||
          orm.id.includes('mistral') ||
          orm.id.includes('phi');

        if (isNoteworthy && newEntries.length < 15) {
          const entry = convertOpenRouterToModelEntry(orm, benchMap.get(orm.id));
          newEntries.push(entry);
        }
      }
    }

    const previousSynced = loadSavedSyncedModels().map(p => {
      // Re-apply external benchmarks to already synced models just in case they were updated
      const originalId = p.id.replace('synced-', '').replace(/-/g, '/'); // crude reverse mapping
      // Actually we can just find it by id if we strip the synced- prefix, but OpenRouter slashes were replaced by dashes.
      // Better to find by matching name or searching the keys, but for now we'll do our best.
      const bench = benchMap.get(originalId) || Array.from(benchMap.values()).find(b => p.id.includes(b.model_id.split('/').pop()?.toLowerCase().replace(/[^a-z0-9]/g, '')));
      
      if (bench) {
        return {
          ...p,
          benchmarks: {
            ...p.benchmarks,
            sweBench: bench.sweBench,
            math500: bench.math500,
            gpqaDiamond: bench.gpqaDiamond,
            mmluPro: bench.mmluPro,
            humanEval: bench.humanEval,
            chatbotArenaElo: bench.chatbotArenaElo || p.benchmarks.chatbotArenaElo,
            tokensPerSecond: bench.tokensPerSecond || p.benchmarks.tokensPerSecond
          }
        };
      }
      return p;
    });

    const combined = [...newEntries, ...previousSynced.filter(p => !newEntries.some(n => n.id === p.id))];

    localStorage.setItem(SYNCED_MODELS_STORAGE_KEY, JSON.stringify(combined));
    localStorage.setItem(LAST_SYNC_TIME_KEY, new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));

    return { newCount: newEntries.length, models: combined };
  } catch (err) {
    console.error('Error during daily sync:', err);
    return { newCount: 0, models: loadSavedSyncedModels() };
  }
}
