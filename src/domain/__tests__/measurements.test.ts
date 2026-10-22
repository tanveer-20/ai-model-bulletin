import { describe, expect, it } from 'vitest';
import type { Measurement } from '../types';
import { asReading, isSourced, measurementValue, provenanceNote, settledReadings } from '../measurements';

describe('provenanceNote', () => {
  it('says nothing about a reading that is not there', () => {
    expect(provenanceNote(undefined)).toBeUndefined();
  });

  it('names the form of the benchmark, who published it and when it was read', () => {
    const note = provenanceNote({
      value: 64.6,
      label: 'SWE-bench Pro',
      source: 'OpenAI',
      observedAt: '2026-10-21',
    });

    expect(note).toContain('SWE-bench Pro');
    expect(note).toContain('Source: OpenAI');
    expect(note).toContain('Read 2026-10-21');
  });

  it('says where to check it', () => {
    const note = provenanceNote({
      value: 64.6,
      source: 'OpenAI',
      sourceId: 'https://openai.com/index/gpt-5-6/',
    });

    expect(note).toContain('https://openai.com/index/gpt-5-6/');
  });

  it('calls an estimate an estimate', () => {
    const note = provenanceNote({ value: 70, method: 'estimated', source: 'a model' });

    expect(note).toContain('Estimated');
    expect(note).not.toContain('Source: a model');
  });

  it('says who measured it, when we did the measuring', () => {
    const note = provenanceNote({ value: 120, method: 'measured' });

    expect(note).toContain('Measured by us');
  });

  it('returns nothing when there is nothing to say', () => {
    expect(provenanceNote({ value: 80 })).toBeUndefined();
  });
});

describe('measurementValue', () => {
  it('gives the number', () => {
    expect(measurementValue({ value: 94.6 })).toBe(94.6);
  });

  it('gives nothing for a missing reading', () => {
    expect(measurementValue(undefined)).toBeUndefined();
  });

  it('gives nothing for a number that is not a number', () => {
    expect(measurementValue({ value: Number.NaN })).toBeUndefined();
  });

  it('gives nothing for a reading whose number never arrived', () => {
    expect(measurementValue({ source: 'OpenAI', observedAt: '2026-10-21' } as Measurement)).toBeUndefined();
  });

  it('gives nothing for a held value', () => {
    expect(measurementValue({ value: undefined } as unknown as Measurement)).toBeUndefined();
  });

  it('gives nothing for a bare number, which carries no measurement', () => {
    expect(measurementValue(64.6 as unknown as Measurement)).toBeUndefined();
  });
});

describe('asReading', () => {
  it('gives a bare number on its own, without a note', () => {
    expect(asReading(76)).toEqual({ value: 76 });
  });

  it('gives nothing for a number that is not a number', () => {
    expect(asReading(Number.NaN)).toBeUndefined();
  });

  it('keeps a reading that carries its number', () => {
    const reading: Measurement = { value: 64.6, sourceId: 'https://openai.com/index/gpt-5-6/', source: 'OpenAI' };
    expect(asReading(reading)).toBe(reading);
  });

  it('gives nothing for a reading whose number never arrived', () => {
    expect(asReading({ source: 'DeepSeek' } as Measurement)).toBeUndefined();
  });
});

describe('settledReadings', () => {
  it('settles every benchmark a map holds to a readable shape', () => {
    const benchmarks = settledReadings({
      sweBench: { value: 64.6, sourceId: 'x' } as Measurement,
      math500: 90,
      mmluPro: undefined,
    });

    expect(benchmarks.sweBench?.value).toBe(64.6);
    expect(benchmarks.math500).toEqual({ value: 90 });
    expect(benchmarks.mmluPro).toBeUndefined();
    expect(Object.keys(benchmarks)).toHaveLength(2);
  });

  it('settles an absent map to an empty one', () => {
    expect(settledReadings(undefined)).toEqual({});
    expect(settledReadings(null)).toEqual({});
  });

  it('drops a reading that cannot produce a number', () => {
    const benchmarks = settledReadings({
      sweBench: { source: 'DeepSeek' } as Measurement,
    });

    expect(benchmarks.sweBench).toBeUndefined();
    expect(Object.keys(benchmarks)).toHaveLength(0);
  });
});

describe('isSourced', () => {
  it('is false for a bare number', () => {
    expect(isSourced({ value: 80 })).toBe(false);
  });

  it('is true when there is a source or a place to check', () => {
    expect(isSourced({ value: 80, source: 'OpenAI' })).toBe(true);
    expect(isSourced({ value: 80, sourceId: 'https://example.com' })).toBe(true);
  });
});
