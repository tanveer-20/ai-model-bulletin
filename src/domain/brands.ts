/**
 * Whose mark a release carries.
 *
 * A release is shown with the real logo of its model family (Claude, Gemini,
 * Qwen) and, when the family has none, of the lab that made it. A release from
 * a lab whose mark we do not hold gets none: nothing is drawn in its place
 * that could be mistaken for a logo.
 */

export interface Brand {
  /** The file in `src/assets/logos`. */
  file: string;
  /** A single-colour mark, drawn in the text colour so it works in both themes. */
  mono?: boolean;
  /** A mark that is only legible on one ground keeps that ground in both themes. */
  plate?: 'light' | 'dark';
  /** The file already is a finished square, edge to edge. */
  square?: boolean;
  /** The brand's own colour. Single-colour marks have none. */
  color?: string;
}

const svg = (name: string, rest: Omit<Brand, 'file'> = {}): Brand => ({ file: `${name}.svg`, ...rest });
const mono = (name: string): Brand => svg(name, { mono: true });

export const BRANDS = {
  openai: mono('openai'),
  claude: svg('claude', { color: '#d97757' }),
  anthropic: mono('anthropic'),
  gemini: svg('gemini', { color: '#3186ff' }),
  google: svg('google', { color: '#4285f4' }),
  nanobanana: svg('nanobanana', { color: '#f3ad61' }),
  meta: svg('meta', { color: '#0082fb' }),
  mistral: svg('mistral', { color: '#fa500f' }),
  qwen: svg('qwen', { color: '#0b2fff', plate: 'light' }),
  alibaba: svg('alibaba', { color: '#ff6003' }),
  kimi: svg('kimi', { color: '#1783ff', plate: 'light' }),
  moonshot: mono('moonshot'),
  grok: mono('grok'),
  xai: mono('xai'),
  deepseek: svg('deepseek', { color: '#4d6bfe' }),
  apple: mono('apple'),
  minimax: svg('minimax', { color: '#f23f5d' }),
  zai: mono('zai'),
  stepfun: svg('stepfun', { color: '#0a84ff' }),
  ling: svg('ling', { color: '#144dff' }),
  antgroup: svg('antgroup', { color: '#1677ff' }),
  upstage: svg('upstage', { color: '#8e7bff' }),
  xiaomimimo: mono('xiaomimimo'),
  tencent: svg('tencent', { color: '#0052d9' }),
  hunyuan: svg('hunyuan', { color: '#0055e9' }),
  nova: svg('nova', { color: '#a23bff' }),
  aws: svg('aws', { color: '#f90', plate: 'light' }),
  microsoft: svg('microsoft', { color: '#00a4ef' }),
  nvidia: svg('nvidia', { color: '#74b71b' }),
  cohere: svg('cohere', { color: '#39594d', plate: 'light' }),
  bytedance: svg('bytedance', { color: '#325ab4' }),
  perplexity: svg('perplexity', { color: '#22b8cd' }),
  ibm: mono('ibm'),
  liquid: mono('liquid'),
  nousresearch: mono('nousresearch'),
  arcee: svg('arcee', { color: '#008c8c' }),
  baidu: svg('baidu', { color: '#2932e1', plate: 'light' }),
  inception: mono('inception'),
  reka: mono('reka'),
  ai21: mono('ai21'),
  ai2: svg('ai2', { color: '#f0529c' }),
  scaledown: { file: 'scaledown.webp', square: true, color: '#1e7be6' },
  radixark: { file: 'radixark.webp', square: true, color: '#e8692c' },
  thinkingmachines: { file: 'thinkingmachines.webp', square: true },
  recursive: { file: 'recursive.webp', plate: 'dark' },
  primeintellect: { file: 'primeintellect.webp', square: true },
  nexagi: { file: 'nexagi.webp', square: true },
  subquadratic: svg('subquadratic', { color: '#eb521e' }),
  aionlabs: svg('aionlabs'),
  fireworks: svg('fireworks', { color: '#5019c5', plate: 'light' }),
  inference: mono('inference'),
  reflection: svg('reflection', { color: '#1e3207', plate: 'light' }),
  sakana: svg('sakana', { color: '#e60000' }),
  typesafe: mono('typesafeai'),
  writer: { file: 'writer.png', plate: 'light' },
  prismml: { file: 'prismml.png', plate: 'light' },
  motif: { file: 'motif.png', plate: 'light', color: '#6079d6' },
  elorian: { file: 'elorian.png', plate: 'light' },
  ricursive: { file: 'ricursive.png', square: true },
  kt: { file: 'kt.png', color: '#ff2e3b' },
} satisfies Record<string, Brand>;

export type BrandId = keyof typeof BRANDS;

/** A model family with a mark of its own, recognised by how its name starts. */
const FAMILIES: [RegExp, BrandId][] = [
  [/^claude\b/i, 'claude'],
  [/^nano banana\b/i, 'nanobanana'],
  [/^gemini\b/i, 'gemini'],
  [/^qwen/i, 'qwen'],
  [/^grok\b/i, 'grok'],
  [/^kimi\b/i, 'kimi'],
  [/^ling/i, 'ling'],
  [/^mimo\b/i, 'xiaomimimo'],
  [/^(hy\d|hunyuan)/i, 'hunyuan'],
  [/^(amazon )?nova\b/i, 'nova'],
];

/** Labs, by source namespace or by name with everything but letters and digits dropped. */
const LABS: Record<string, BrandId> = {
  openai: 'openai',
  anthropic: 'anthropic',
  google: 'google',
  googledeepmind: 'google',
  meta: 'meta',
  metaai: 'meta',
  metallama: 'meta',
  mistral: 'mistral',
  mistralai: 'mistral',
  qwen: 'qwen',
  alibaba: 'alibaba',
  alibabacloud: 'alibaba',
  moonshot: 'moonshot',
  moonshotai: 'moonshot',
  xai: 'xai',
  deepseek: 'deepseek',
  apple: 'apple',
  minimax: 'minimax',
  zai: 'zai',
  stepfun: 'stepfun',
  inclusionai: 'antgroup',
  upstage: 'upstage',
  xiaomi: 'xiaomimimo',
  tencent: 'tencent',
  amazon: 'aws',
  microsoft: 'microsoft',
  nvidia: 'nvidia',
  cohere: 'cohere',
  bytedance: 'bytedance',
  bytedanceseed: 'bytedance',
  perplexity: 'perplexity',
  ibm: 'ibm',
  ibmgranite: 'ibm',
  liquid: 'liquid',
  liquidai: 'liquid',
  nousresearch: 'nousresearch',
  arcee: 'arcee',
  arceeai: 'arcee',
  baidu: 'baidu',
  inception: 'inception',
  rekaai: 'reka',
  reka: 'reka',
  ai21: 'ai21',
  allenai: 'ai2',
  scaledown: 'scaledown',
  radixark: 'radixark',
  thinkingmachines: 'thinkingmachines',
  recursive: 'recursive',
  primeintellect: 'primeintellect',
  nexagi: 'nexagi',
  subquadratic: 'subquadratic',
  aionlabs: 'aionlabs',
  fireworks: 'fireworks',
  inferencenet: 'inference',
  reflection: 'reflection',
  sakana: 'sakana',
  typesafe: 'typesafe',
  writer: 'writer',
  prismml: 'prismml',
  motiftechnologies: 'motif',
  elorian: 'elorian',
  ricursive: 'ricursive',
  ricursiveai: 'ricursive',
  kt: 'kt',
};

const flat = (text: string) => text.toLowerCase().replace(/[^a-z0-9]/g, '');

const labBrand = (name: string): BrandId | null => {
  const key = flat(name);
  return Object.hasOwn(LABS, key) ? LABS[key] : null;
};

/** The mark of a lab, for places that show a lab rather than a release. */
export function brandForLab(lab: string): BrandId | null {
  return labBrand(lab);
}

/** The mark of a release: its family's, else its lab's, else none. */
export function brandForModel(model: { name: string; creator: string; stableId?: string }): BrandId | null {
  const name = model.name.trim();
  const family = FAMILIES.find(([pattern]) => pattern.test(name));
  if (family) return family[1];

  // The source's namespace names the lab even where the catalogue could only
  // file the release under "Open Community".
  const namespace = /^openrouter:~?([^/]+)\//.exec(model.stableId ?? '')?.[1];
  return (namespace ? labBrand(namespace) : null) ?? labBrand(model.creator);
}
