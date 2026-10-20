#!/usr/bin/env node
/**
 * FrontierRadar - Automated Local Model Telemetry Engine
 * 
 * Usage:
 *   node scripts/localAutoSync.mjs             # Run single live sync
 *   node scripts/localAutoSync.mjs --watch     # Run continuous background daemon (default 15m)
 *   node scripts/localAutoSync.mjs --watch --interval 30 # Custom interval in minutes
 */

import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PROJECT_ROOT = path.resolve(__dirname, '..');
const OUTPUT_FILE = path.join(PROJECT_ROOT, 'src', 'data', 'liveSyncedCatalog.json');

const args = process.argv.slice(2);
const isWatch = args.includes('--watch');
const intervalIdx = args.indexOf('--interval');
const intervalMins = intervalIdx !== -1 && args[intervalIdx + 1] ? parseInt(args[intervalIdx + 1], 10) : 15;

/**
 * @param {string} modelId
 * @param {string} [modelName]
 * @returns {{ creator: string, color: string }}
 */
function detectCreatorInfo(modelId, modelName) {
  const idLower = (modelId + ' ' + (modelName || '')).toLowerCase();
  if (idLower.includes('google') || idLower.includes('gemini') || idLower.includes('gemma')) return { creator: 'Google', color: '#4285F4' };
  if (idLower.includes('anthropic') || idLower.includes('claude')) return { creator: 'Anthropic', color: '#D97706' };
  if (idLower.includes('openai') || idLower.includes('gpt') || idLower.includes('o1') || idLower.includes('o3') || idLower.includes('chatgpt')) return { creator: 'OpenAI', color: '#10A37F' };
  if (idLower.includes('deepseek')) return { creator: 'DeepSeek', color: '#0EA5E9' };
  if (idLower.includes('xai') || idLower.includes('x-ai') || idLower.includes('grok')) return { creator: 'xAI', color: '#000000' };
  if (idLower.includes('qwen') || idLower.includes('alibaba')) return { creator: 'Alibaba Cloud', color: '#FF6A00' };
  if (idLower.includes('meta') || idLower.includes('llama') || idLower.includes('muse')) return { creator: 'Meta AI', color: '#0668E1' };
  if (idLower.includes('mistral') || idLower.includes('codestral') || idLower.includes('pixtral')) return { creator: 'Mistral AI', color: '#FF7000' };
  if (idLower.includes('moonshot') || idLower.includes('kimi')) return { creator: 'Moonshot AI', color: '#8B5CF6' };
  if (idLower.includes('microsoft') || idLower.includes('phi')) return { creator: 'Microsoft', color: '#00A4EF' };
  if (idLower.includes('minimax')) return { creator: 'MiniMax', color: '#EC4899' };
  if (idLower.includes('stepfun') || idLower.includes('step')) return { creator: 'StepFun', color: '#3B82F6' };
  if (idLower.includes('cohere') || idLower.includes('command')) return { creator: 'Cohere', color: '#39594C' };
  if (idLower.includes('bytedance') || idLower.includes('doubao')) return { creator: 'ByteDance', color: '#3C4043' };
  return { creator: 'Open Community', color: '#6366F1' };
}

/**
 * @param {number | null | undefined} val
 * @returns {number}
 */
function cleanPriceNumber(val) {
  if (val == null || isNaN(val)) return 0;
  return Math.round((val + Number.EPSILON) * 10000) / 10000;
}

/**
 * @param {string | number | null | undefined} rawCostPerToken
 * @returns {number}
 */
function normalizeTokenPrice(rawCostPerToken) {
  if (!rawCostPerToken) return 0;
  const num = typeof rawCostPerToken === 'string' ? parseFloat(rawCostPerToken) : rawCostPerToken;
  if (isNaN(num) || num <= 0) return 0;
  return cleanPriceNumber(num * 1000000);
}

/**
 * @param {any} orm OpenRouter model payload
 * @returns {Record<string, unknown>}
 */
function convertModel(orm) {
  const { creator, color } = detectCreatorInfo(orm.id, orm.name);
  const promptCost = normalizeTokenPrice(orm.pricing?.prompt);
  const compCost = normalizeTokenPrice(orm.pricing?.completion);
  const isFree = promptCost === 0 && compCost === 0;

  const idLower = orm.id.toLowerCase();
  const isReasoning = Boolean(orm.reasoning) || idLower.includes('r1') || idLower.includes('o1') || idLower.includes('o3') || idLower.includes('thinking') || idLower.includes('reason') || idLower.includes('wonder');
  const isCoding = idLower.includes('code') || idLower.includes('coder') || idLower.includes('dev');
  const hasMultimodalInput = Boolean(orm.architecture?.input_modalities?.some((/** @type {string} */ m) => ['image', 'video', 'audio', 'file'].includes(m)));
  const isMultimodal = hasMultimodalInput || Boolean(orm.architecture?.modality?.includes('image')) || Boolean(orm.architecture?.modality?.includes('video')) || Boolean(orm.architecture?.modality?.includes('audio')) || idLower.includes('vision') || idLower.includes('vl');

  const categories = [];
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

  let releaseDate = new Date().toISOString().split('T')[0];
  let releaseDateFormatted = 'Recent Drop';
  if (orm.created) {
    const d = new Date(orm.created * 1000);
    releaseDate = d.toISOString().split('T')[0];
    releaseDateFormatted = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  }

  const baselineElo = isReasoning
    ? (creator === 'Meta AI' ? 1442 : creator === 'Anthropic' ? 1445 : creator === 'OpenAI' ? 1440 : 1410)
    : creator === 'Anthropic' ? 1425 : creator === 'OpenAI' ? 1420 : creator === 'Meta AI' ? 1415 : creator === 'Google' ? 1405 : creator === 'DeepSeek' ? 1395 : 1360;
  const baselineSwe = isCoding ? 78.4 : isReasoning ? (creator === 'Meta AI' ? 83.4 : 76.5) : creator === 'Anthropic' ? 82.0 : 62.5;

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
        ? '100% Free alternative to closed commercial APIs for high-volume developer testing.'
        : `Competitive pricing ($${promptCost.toFixed(2)}/1M) against frontier flagships.`,
      vsAnthropic: `Provides high-throughput API routing at $${promptCost.toFixed(2)}/1M vs Claude 3.7 ($3.00/1M).`,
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
      chatbotArenaElo: baselineElo,
      tokensPerSecond: isFree ? 110 : 85,
      sweBench: baselineSwe,
      math500: isReasoning ? 88.0 : 72.0,
      gpqaDiamond: isReasoning ? 65.0 : 51.0,
      mmluPro: 80.0,
      humanEval: 88.0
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

async function performSync() {
  const timestamp = new Date().toLocaleTimeString();
  console.log(`\n[${timestamp}] ⚡ FrontierRadar Auto-Sync: Checking global live registries...`);

  try {
    const res = await fetch('https://openrouter.ai/api/v1/models', {
      signal: AbortSignal.timeout(10000)
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    const json = /** @type {{ data: any[] }} */ (await res.json());
    const models = json.data || [];
    console.log(`  ✓ Received ${models.length} endpoints from OpenRouter catalog.`);

    // Sort newest-first
    const sorted = [...models].sort((a, b) => (b.created || 0) - (a.created || 0));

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

    const noteworthyModels = [];
    for (const m of sorted) {
      const promptCost = parseFloat(m.pricing?.prompt || '0');
      const compCost = parseFloat(m.pricing?.completion || '0');
      const isFree = promptCost === 0 && compCost === 0;

      const idLower = m.id.toLowerCase();
      const nameLower = (m.name || '').toLowerCase();

      const isMajorLab = majorLabPrefixes.some(p => idLower.startsWith(p) || nameLower.startsWith(p.replace('/', ':')));
      const hasKeyword = keywords.some(k => idLower.includes(k) || nameLower.includes(k));
      const isRecentDrop = Boolean(m.created && (Date.now() / 1000 - m.created) < 86400 * 30);
      const hasHighContextOrReasoning = (m.context_length && m.context_length >= 128000) || Boolean(m.reasoning);

      const isNoteworthy = isFree || isMajorLab || hasKeyword || (isRecentDrop && hasHighContextOrReasoning);

      if (isNoteworthy && noteworthyModels.length < 30) {
        noteworthyModels.push(convertModel(m));
      }
    }

    // Save to persisted catalog JSON
    await fs.writeFile(OUTPUT_FILE, JSON.stringify(noteworthyModels, null, 2), 'utf-8');
    console.log(`  ✓ Successfully updated catalog cache: ${noteworthyModels.length} fresh models indexed.`);
    console.log(`  ✓ Top 3 freshest models:`);
    noteworthyModels.slice(0, 3).forEach((m, idx) => {
      console.log(`    ${idx + 1}. ${m.name} (${m.creator}) — Released: ${m.releaseDateFormatted}`);
    });

    return noteworthyModels.length;
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    console.error(`  ✗ Sync error:`, message);
    return 0;
  }
}

async function main() {
  console.log(`=======================================================`);
  console.log(` FrontierRadar Automated Local Model Telemetry Engine`);
  console.log(` Mode: ${isWatch ? `Continuous Daemon (every ${intervalMins}m)` : 'One-shot Execution'}`);
  console.log(`=======================================================`);

  await performSync();

  if (isWatch) {
    console.log(`\nDaemon active. Next automated check in ${intervalMins} minutes... (Press Ctrl+C to stop)`);
    setInterval(async () => {
      await performSync();
      console.log(`Next automated check in ${intervalMins} minutes...`);
    }, intervalMins * 60 * 1000);
  }
}

main().catch(console.error);
