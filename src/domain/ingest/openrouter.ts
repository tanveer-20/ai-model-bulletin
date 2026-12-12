import { creatorForSourceId, KNOWN_NAMESPACES } from '../creators';
import type { ModelRecord, ReasoningCapability } from '../types';
import { normalizeTokenPrice } from '../../utils/formatters';

/**
 * The subset of the OpenRouter model payload the ingest pipeline consumes.
 * Declared here, at the adapter, rather than in the shared UI types.
 */
export interface OpenRouterModel {
  id: string;
  canonical_slug?: string;
  hugging_face_id?: string | null;
  links?: { details?: string };
  name?: string;
  created?: number;
  description?: string;
  context_length?: number;
  pricing?: { prompt?: string | number; completion?: string | number };
  architecture?: {
    modality?: string;
    instruct_type?: string | null;
    input_modalities?: string[];
  };
  reasoning?: { mandatory?: boolean } | boolean | null;
}

export interface Classification {
  categories: string[];
  isReasoning: boolean;
  isCoding: boolean;
  isMultimodal: boolean;
  isFree: boolean;
  inputPer1M: number;
  outputPer1M: number;
}

const REASONING_CAPABILITIES: Record<string, ReasoningCapability> = {
  reasoning: 'Pure RL Reasoning',
  thinking: 'Thinking Slider',
  standard: 'Standard',
};

export function classify(model: OpenRouterModel): Classification {
  const idLower = model.id.toLowerCase();
  const inputPer1M = normalizeTokenPrice(model.pricing?.prompt);
  const outputPer1M = normalizeTokenPrice(model.pricing?.completion);
  const isFree = inputPer1M === 0 && outputPer1M === 0;

  const isReasoning =
    hasReasoningFlag(model) ||
    idLower.includes('r1') ||
    idLower.includes('o1') ||
    idLower.includes('o3') ||
    idLower.includes('thinking') ||
    idLower.includes('reason');

  const isCoding = idLower.includes('code') || idLower.includes('coder') || idLower.includes('dev');

  const modalities = model.architecture?.input_modalities ?? [];
  const isMultimodal =
    modalities.some((m) => ['image', 'video', 'audio', 'file'].includes(m)) ||
    ['image', 'video', 'audio'].some((m) => model.architecture?.modality?.includes(m)) ||
    idLower.includes('vision') ||
    idLower.includes('vl');

  const creator = creatorForSourceId(model.id, model.name);
  const categories: string[] = [];

  if (['openai', 'anthropic', 'google', 'meta', 'deepseek', 'xai'].includes(creator.id)) {
    categories.push('frontier');
  }
  if (isReasoning) categories.push('reasoning');
  if (isCoding) categories.push('coding');
  if (isMultimodal) categories.push('multimodal');
  if (['meta', 'deepseek', 'alibaba', 'mistral', 'moonshot'].includes(creator.id)) {
    categories.push('open-weight');
  }
  if (categories.length === 0 || isFree || idLower.includes('flash') || idLower.includes('mini')) {
    categories.push('ultra-fast');
  }

  return { categories, isReasoning, isCoding, isMultimodal, isFree, inputPer1M, outputPer1M };
}

export function hasReasoningFlag(model: OpenRouterModel): boolean {
  if (typeof model.reasoning === 'boolean') return model.reasoning;
  if (model.reasoning && typeof model.reasoning === 'object') {
    return model.reasoning.mandatory === true;
  }
  return false;
}

/**
 * Which releases are worth cataloguing.
 *
 * The previous implementation used a whitelist of model *names*
 * (`gpt`, `claude`, `llama`, …). That is why a new release called
 * `meta/muse-wonder` was invisible until the list was patched by hand: the
 * filter could not see that the namespace already told us who released it.
 */
export interface NoteworthyPolicy {
  knownNamespaces: string[];
  recentWindowDays: number;
  highContextTokens: number;
}

export const DEFAULT_POLICY: NoteworthyPolicy = {
  knownNamespaces: KNOWN_NAMESPACES,
  recentWindowDays: 30,
  highContextTokens: 128_000,
};

const ALL_ROUTING_SUFFIX_RE = /(?::(?:free|batch|tee|extended|thinking|nitro|floor))+$/i;
const NON_PRIMARY_ROUTING_SUFFIX_RE = /:(?:batch|tee|extended|thinking|nitro|floor)$/i;

/**
 * Strip OpenRouter routing-tier suffixes (`:free`, `:batch`, `:tee`,
 * `:extended`, `:thinking`, `:nitro`, `:floor`) from a model identifier.
 */
export function canonicalModelId(id: string): string {
  return id.trim().replace(ALL_ROUTING_SUFFIX_RE, '');
}

/**
 * Return true when an OpenRouter model identifier is a floating alias
 * (`~*` or `*-latest`, including routing-suffixed variants).
 */
export function isOpenRouterFloatingAlias(id: string): boolean {
  const trimmed = id.trim();
  const baseId = canonicalModelId(trimmed);
  return trimmed.startsWith('~') || baseId.toLowerCase().endsWith('-latest');
}

/**
 * Return true when an OpenRouter model identifier targets a non-primary
 * routing tier (`:batch`, `:tee`, `:extended`, `:thinking`, `:nitro`, `:floor`).
 */
export function isNonPrimaryRoutingVariant(id: string): boolean {
  const withoutFree = id.trim().replace(/:free$/i, '');
  return NON_PRIMARY_ROUTING_SUFFIX_RE.test(withoutFree);
}

export function isNoteworthy(model: OpenRouterModel, now: Date, policy: NoteworthyPolicy = DEFAULT_POLICY): boolean {
  if (isOpenRouterFloatingAlias(model.id) || isNonPrimaryRoutingVariant(model.id)) {
    return false;
  }

  const classification = classify(model);

  if (classification.isFree) return true;

  const namespace = model.id.includes('/') ? `${model.id.split('/')[0].toLowerCase()}/` : '';
  if (namespace && policy.knownNamespaces.includes(namespace)) return true;

  const isRecent = model.created ? now.getTime() / 1000 - model.created < policy.recentWindowDays * 86_400 : false;
  const isLarge = (model.context_length ?? 0) >= policy.highContextTokens;

  return isRecent && (hasReasoningFlag(model) || isLarge);
}

export function toModelRecord(model: OpenRouterModel, now: Date): ModelRecord {
  const classification = classify(model);
  const creator = creatorForSourceId(model.id, model.name);
  const contextWindowTokens = model.context_length ?? 128_000;

  const releaseDate = model.created
    ? new Date(model.created * 1000).toISOString().split('T')[0]
    : now.toISOString().split('T')[0];

  const releaseDateFormatted = model.created
    ? new Date(model.created * 1000).toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      })
    : 'Recent Drop';

  return {
    id: `openrouter:${model.id}`,
    name: model.name ?? model.id.split('/').pop() ?? model.id,
    creatorId: creator.id,
    releaseDate,
    releaseDateFormatted,
    pricing: {
      inputPer1M: classification.inputPer1M,
      outputPer1M: classification.outputPer1M,
      freeTier: classification.isFree ? { kind: 'endpoint', note: 'Free endpoint on OpenRouter' } : null,
    },
    specs: {
      contextWindowTokens,
      parameters: 'Cloud Routed',
      architecture: model.architecture?.instruct_type || 'Transformer',
      modality: model.architecture?.modality || 'Text, Code',
      license: classification.isFree ? 'Free Open Endpoint' : 'Commercial API',
    },
    reasoningCapability: classification.isReasoning
      ? REASONING_CAPABILITIES.reasoning
      : REASONING_CAPABILITIES.standard,
    links: {
      openRouter: `https://openrouter.ai/${model.id}`,
      playground: `https://openrouter.ai/${model.id}`,
    },
    source: 'openrouter',
    sourceId: model.id,
    firstSeenAt: now.toISOString(),
    supersededAt: null,
  };
}
