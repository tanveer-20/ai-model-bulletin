import { describe, expect, it } from 'vitest';
import { INITIAL_MODELS } from '../../../data/modelsData';
import type { ModelEntry } from '../../../types/model';
import { buildScoreRows } from '../../compare/scoreRows';
import { scoreGroups, sourceText } from '../../scores/present';
import { composeCatalog } from '../compose';
import { restoreCuratedProvenance, withCuratedProvenance } from '../curated';

const NOW = new Date('2026-10-21T12:00:00.000Z');

/** What a JSON/Supabase round-trip does to a row: keep the data, drop nothing the table stores. */
const roundTrip = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

describe('curated provenance survives a database round-trip', () => {
  const bundled = withCuratedProvenance(INITIAL_MODELS);

  it('keeps the publisher and the form of the benchmark when the store held bare numbers', () => {
    // The daily upload used to write INITIAL_MODELS as the editor typed them.
    const stored = roundTrip(INITIAL_MODELS) as unknown as ModelEntry[];
    const composed = composeCatalog({ bundled, remote: stored, now: NOW });

    const sol = composed.find((model) => model.id === 'gpt-5-6-sol')!;
    const fable = composed.find((model) => model.id === 'claude-fable-5')!;

    expect(sol.benchmarks.sweBench).toEqual(
      expect.objectContaining({ value: 64.6, label: 'SWE-bench Pro', source: 'OpenAI' })
    );
    expect(fable.benchmarks.sweBench).toEqual(
      expect.objectContaining({ value: 95, label: 'SWE-bench Verified', source: 'Anthropic' })
    );

    const solSwe = scoreGroups(sol).find((group) => group.id === 'reported:SWE-bench Pro')!;
    expect(sourceText(solSwe, solSwe.lines[0], NOW)).toMatch(/^Reported by OpenAI/);

    const sweRows = buildScoreRows([sol, fable]).rows.filter((row) => row.name.includes('SWE-bench'));
    expect(sweRows.map((row) => row.id).sort()).toEqual(['reported:SWE-bench Pro', 'reported:SWE-bench Verified']);
    expect(sweRows.every((row) => row.cells.filter(Boolean).length === 1)).toBe(true);
  });

  it('keeps provenance when the upload wrote sourced readings', () => {
    const stored = roundTrip(withCuratedProvenance(INITIAL_MODELS));
    const remote = stored.map(restoreCuratedProvenance);
    const composed = composeCatalog({ bundled, remote, now: NOW });

    const sol = composed.find((model) => model.id === 'gpt-5-6-sol')!;
    expect(sol.benchmarks.sweBench?.label).toBe('SWE-bench Pro');
    expect(sol.benchmarks.sweBench?.source).toBe('OpenAI');
    expect(sol.benchmarks.gpqaDiamond?.sourceId).toContain('openai.com');
  });
});
