import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { INITIAL_MODELS } from '../../src/data/modelsData';
import { withCuratedProvenance } from '../../src/domain/catalog/curated';

const source = readFileSync(resolve(import.meta.dirname, '../uploadModels.ts'), 'utf8');

describe('uploadModels', () => {
  it('writes the curated catalogue with its provenance joined in', () => {
    expect(source).toMatch(/withCuratedProvenance\(INITIAL_MODELS\)/);
    expect(source).not.toMatch(/for \(const model of INITIAL_MODELS\)/);

    const sol = withCuratedProvenance(INITIAL_MODELS).find((model) => model.id === 'gpt-5-6-sol');
    expect(sol?.benchmarks.sweBench).toEqual(
      expect.objectContaining({ value: 64.6, label: 'SWE-bench Pro', source: 'OpenAI' })
    );
  });
});
