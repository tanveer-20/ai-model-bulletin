/**
 * Creator registry.
 *
 * Creators are identified by the *namespace* the source gives them
 * (`meta/muse-wonder` → `meta`), not by matching words in a name. The old
 * substring heuristic is what produced a "Meta" alongside a "Meta AI", an
 * "Alibaba" alongside an "Alibaba Cloud", and a quarter of the catalog filed
 * under "Open Community".
 */

export interface Creator {
  /** Canonical identifier. */
  id: string;
  /** Display name. */
  displayName: string;
  /** Brand colour used for the avatar dot. */
  color: string;
  /** Source namespaces that belong to this creator. */
  namespaces: string[];
  /** Legacy or user-supplied spellings that map onto this creator. */
  aliases: string[];
}

export const CREATORS: Creator[] = [
  {
    id: 'openai',
    displayName: 'OpenAI',
    color: '#10A37F',
    namespaces: ['openai/'],
    aliases: ['OpenAI', 'Openai'],
  },
  {
    id: 'anthropic',
    displayName: 'Anthropic',
    color: '#D97706',
    namespaces: ['anthropic/'],
    aliases: ['Anthropic'],
  },
  {
    id: 'google',
    displayName: 'Google',
    color: '#4285F4',
    namespaces: ['google/', 'googleai/', 'google-deepmind/'],
    aliases: ['Google', 'Google DeepMind'],
  },
  {
    id: 'meta',
    displayName: 'Meta AI',
    color: '#0668E1',
    namespaces: ['meta/', 'meta-llama/'],
    aliases: ['Meta AI', 'Meta', 'Meta AI Research'],
  },
  {
    id: 'deepseek',
    displayName: 'DeepSeek',
    color: '#0EA5E9',
    namespaces: ['deepseek/'],
    aliases: ['DeepSeek'],
  },
  {
    id: 'xai',
    displayName: 'xAI',
    color: '#000000',
    namespaces: ['x-ai/', 'xai/'],
    aliases: ['xAI'],
  },
  {
    id: 'mistral',
    displayName: 'Mistral AI',
    color: '#FF7000',
    namespaces: ['mistralai/', 'mistral/'],
    aliases: ['Mistral AI', 'Mistral'],
  },
  {
    id: 'alibaba',
    displayName: 'Alibaba Cloud',
    color: '#FF6A00',
    namespaces: ['qwen/', 'alibaba/', 'alibaba-cloud/'],
    aliases: ['Alibaba Cloud', 'Alibaba', 'Alibaba Qwen'],
  },
  {
    id: 'moonshot',
    displayName: 'Moonshot AI',
    color: '#8B5CF6',
    namespaces: ['moonshotai/', 'moonshot/'],
    aliases: ['Moonshot AI', 'Moonshot', 'Moonshot AI Research'],
  },
  {
    id: 'microsoft',
    displayName: 'Microsoft',
    color: '#00A4EF',
    namespaces: ['microsoft/'],
    aliases: ['Microsoft'],
  },
  {
    id: 'nvidia',
    displayName: 'NVIDIA',
    color: '#76B900',
    namespaces: ['nvidia/'],
    aliases: ['NVIDIA', 'Nvidia'],
  },
  {
    id: 'cohere',
    displayName: 'Cohere',
    color: '#39594C',
    namespaces: ['cohere/'],
    aliases: ['Cohere'],
  },
  {
    id: 'bytedance',
    displayName: 'ByteDance',
    color: '#3C4043',
    namespaces: ['bytedance/', 'doubao/'],
    aliases: ['ByteDance', 'Doubao'],
  },
  {
    id: 'minimax',
    displayName: 'MiniMax',
    color: '#EC4899',
    namespaces: ['minimax/'],
    aliases: ['MiniMax'],
  },
  {
    id: 'stepfun',
    displayName: 'StepFun',
    color: '#3B82F6',
    namespaces: ['stepfun/'],
    aliases: ['StepFun', 'StepFun AI'],
  },
  {
    id: 'inclusionai',
    displayName: 'InclusionAI',
    color: '#14B8A6',
    namespaces: ['inclusionai/'],
    aliases: ['InclusionAI', 'inclusionAI'],
  },
  {
    id: 'community',
    displayName: 'Open Community',
    color: '#6366F1',
    namespaces: [],
    aliases: ['Open Community', 'Community', 'Other / Open Source'],
  },
];

const BY_ID = new Map(CREATORS.map((creator) => [creator.id, creator]));

const BY_NAMESPACE = new Map<string, Creator>();
for (const creator of CREATORS) {
  for (const namespace of creator.namespaces) {
    BY_NAMESPACE.set(namespace.toLowerCase(), creator);
  }
}

const BY_ALIAS = new Map<string, Creator>();
for (const creator of CREATORS) {
  BY_ALIAS.set(creator.displayName.toLowerCase(), creator);
  for (const alias of creator.aliases) {
    BY_ALIAS.set(alias.toLowerCase(), creator);
  }
}

export const COMMUNITY_CREATOR_ID = 'community';

export function getCreator(id: string): Creator {
  return BY_ID.get(id) ?? BY_ID.get(COMMUNITY_CREATOR_ID)!;
}

/** The canonical display name for a creator id. */
export function creatorDisplayName(id: string): string {
  return getCreator(id).displayName;
}

/** The canonical display name for a free-text creator name. */
export function canonicalCreatorName(name: string): string {
  return getCreator(creatorIdForName(name)).displayName;
}

export function creatorIdForNamespace(namespace: string): string {
  return BY_NAMESPACE.get(namespace.toLowerCase())?.id ?? COMMUNITY_CREATOR_ID;
}

/** Resolve a free-text creator name (curated data, user input) to an id. */
export function creatorIdForName(name: string): string {
  return BY_ALIAS.get(name.trim().toLowerCase())?.id ?? COMMUNITY_CREATOR_ID;
}

/**
 * Resolve the creator for a source identifier such as `meta/muse-wonder`.
 * The namespace is authoritative; the name is only a fallback for sources
 * that do not namespace their models.
 */
export function creatorForSourceId(sourceId: string, name?: string): Creator {
  const namespace = sourceId.includes('/') ? `${sourceId.split('/')[0].toLowerCase()}/` : '';
  if (namespace && BY_NAMESPACE.has(namespace)) {
    return BY_NAMESPACE.get(namespace)!;
  }
  if (name) {
    const byName = BY_ALIAS.get(name.trim().toLowerCase());
    if (byName) return byName;
  }
  return BY_ID.get(COMMUNITY_CREATOR_ID)!;
}

/** Every namespace that belongs to a known lab. */
export const KNOWN_NAMESPACES = Array.from(BY_NAMESPACE.keys());
