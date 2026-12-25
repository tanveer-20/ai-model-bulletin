import { describe, expect, it } from 'vitest';
import { BRANDS, brandForLab, brandForModel } from '../brands';
import { INITIAL_MODELS } from '../../data/modelsData';

const model = (name: string, creator: string, stableId?: string) => ({ name, creator, stableId });

describe('brandForModel', () => {
  it('prefers the mark of the model family over the lab', () => {
    expect(brandForModel(model('Claude Fable 5.2', 'Anthropic'))).toBe('claude');
    expect(brandForModel(model('Nano Banana 3', 'Google'))).toBe('nanobanana');
    expect(brandForModel(model('Qwen4 Max', 'Alibaba Cloud'))).toBe('qwen');
  });

  it('uses the lab when the family has no mark of its own', () => {
    expect(brandForModel(model('GPT-6.3 Astra', 'OpenAI'))).toBe('openai');
    expect(brandForModel(model('Muse Ember', 'Meta AI'))).toBe('meta');
  });

  it('does not read a family out of the middle of a name', () => {
    expect(brandForModel(model('DaisyRose 27B', 'RadixArk'))).toBe('radixark');
    expect(brandForModel(model('Inkling 2 Mini', 'Thinking Machines'))).toBe('thinkingmachines');
  });

  it('reads the lab from the source id when the catalogue could not name it', () => {
    expect(brandForModel(model('Amazon Ergo', 'Open Community', 'openrouter:amazon/ergo-1.0'))).toBe('aws');
  });

  it('claims no mark for a lab it does not know', () => {
    expect(brandForModel(model('Mystery 1', 'Unheard Of Labs'))).toBeNull();
    expect(brandForLab('constructor')).toBeNull();
  });

  it('has a mark for every curated release', () => {
    expect(INITIAL_MODELS.filter((m) => !brandForModel(m)).map((m) => m.name)).toEqual([]);
  });
});

describe('BRANDS', () => {
  it('points only at files that exist', () => {
    const files = Object.keys(import.meta.glob('../../assets/logos/*.{svg,webp,png}')).map((path) => path.split('/').pop());
    const missing = Object.values(BRANDS).filter((brand) => !files.includes(brand.file));
    expect(missing).toEqual([]);
  });
});
