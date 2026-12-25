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
  /** Per token, plus any flat fee (`request`, `image`). `-1` means the price varies. */
  pricing?: Record<string, unknown> & { prompt?: string | number; completion?: string | number };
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
  /** Null when no fixed price per token is published. */
  inputPer1M: number | null;
  outputPer1M: number | null;
}

/**
 * What a release costs per million tokens.
 *
 * A router quotes `-1` because its price varies, and a music model charges per
 * song and quotes zero per token. Neither is free, and neither has a price per
 * token to show.
 */
function readPrices(pricing: OpenRouterModel['pricing']) {
  const input = Number(pricing?.prompt ?? NaN);
  const output = Number(pricing?.completion ?? NaN);
  const isPriced = input >= 0 && output >= 0;
  const hasOtherFee = Object.values(pricing ?? {}).some((fee) => Number(fee) > 0);
  const isFree = isPriced && !hasOtherFee;
  if (!isPriced || (input === 0 && output === 0 && !isFree)) {
    return { inputPer1M: null, outputPer1M: null, isFree: false };
  }
  return { inputPer1M: normalizeTokenPrice(input), outputPer1M: normalizeTokenPrice(output), isFree };
}

const REASONING_CAPABILITIES: Record<string, ReasoningCapability> = {
  reasoning: 'Pure RL Reasoning',
  thinking: 'Thinking Slider',
  standard: 'Standard',
};

export function classify(model: OpenRouterModel): Classification {
  const idLower = model.id.toLowerCase();
  const { inputPer1M, outputPer1M, isFree } = readPrices(model.pricing);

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
  /** How far back the catalogue reaches. Older releases are left to the curated list. */
  catalogueWindowDays: number;
  highContextTokens: number;
}

export const DEFAULT_POLICY: NoteworthyPolicy = {
  knownNamespaces: KNOWN_NAMESPACES,
  catalogueWindowDays: 365,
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

  // OpenRouter's own namespace holds routers that pick a model for you, which
  // nobody released.
  if (model.id.toLowerCase().startsWith('openrouter/')) return false;

  const classification = classify(model);

  if (classification.isFree) return true;

  const namespace = model.id.includes('/') ? `${model.id.split('/')[0].toLowerCase()}/` : '';
  if (namespace && policy.knownNamespaces.includes(namespace)) return true;

  // A lab the registry does not know is held to a bar, but for as long as
  // everyone else: it used to vanish after a month.
  const isRecent = Boolean(model.created) && isWithinCatalogue(model, now, policy);
  const isLarge = (model.context_length ?? 0) >= policy.highContextTokens;

  return isRecent && (hasReasoningFlag(model) || isLarge);
}

/** Whether a release falls inside the span the catalogue covers. An undated one is taken as current. */
export function isWithinCatalogue(
  model: OpenRouterModel,
  now: Date,
  policy: NoteworthyPolicy = DEFAULT_POLICY
): boolean {
  if (!model.created) return true;
  return now.getTime() / 1000 - model.created <= policy.catalogueWindowDays * 86_400;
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
      // Upstream names a repository only when the weights are published.
      ...(model.hugging_face_id ? { huggingFace: `https://huggingface.co/${model.hugging_face_id}` } : {}),
    },
    source: 'openrouter',
    sourceId: model.id,
    firstSeenAt: now.toISOString(),
    supersededAt: null,
  };
}
