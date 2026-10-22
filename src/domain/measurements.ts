import type { ModelBenchmarks } from '../types/model';
import type { Measurement } from './types';

/**
 * What a reading says about itself.
 *
 * The interface used to show a benchmark as a bare number, which meant the
 * reader could not tell a vendor's own figure from one we measured, nor
 * when it was read, nor which form of the benchmark it was. This is the
 * sentence that says all three.
 */

/** The parts of a reading that a reader is shown. */
export interface ProvenanceNote {
  /** Which form of the benchmark: "SWE-bench Pro". */
  label?: string;
  /** Who published it: "OpenAI". */
  source?: string;
  /** Where to check it: "https://openai.com/index/gpt-5-6/". */
  sourceId?: string;
  /** When it was read: "2026-10-21". */
  observedAt?: string;
  /** How it was obtained: "reported", "measured" or "estimated". */
  method?: Measurement['method'];
}

/**
 * The sentence under a number.
 *
 * Returns nothing when there is nothing to say — a number with no reading
 * behind it is shown on its own, without a pretend explanation.
 */
export function provenanceNote(measurement?: Measurement): string | undefined {
  if (!measurement) return undefined;

  const parts: string[] = [];

  if (measurement.label) parts.push(measurement.label);

  switch (measurement.method) {
    case 'estimated':
      parts.push('Estimated');
      break;
    case 'measured':
      parts.push('Measured by us');
      break;
    default:
      if (measurement.source) parts.push(`Source: ${measurement.source}`);
      break;
  }

  if (measurement.observedAt) parts.push(`Read ${measurement.observedAt}`);

  const note = parts.join(' · ');
  const source = measurement.sourceId
    ? note
      ? `${note} · ${measurement.sourceId}`
      : measurement.sourceId
    : note;

  return source || undefined;
}

/**
 * The number itself, or nothing.
 *
 * A missing measurement is not zero, so this returns `undefined` rather than
 * a number that would compare and render as though it had been measured.
 */
export function measurementValue(measurement?: Measurement): number | undefined {
  if (!measurement) return undefined;
  return Number.isFinite(measurement.value) ? measurement.value : undefined;
}

/**
 * Whatever a store held, brought to the one shape a reading can take.
 *
 * The layers below the catalogue write benchmarks in shapes the catalogue
 * does not — a cache from before the readings stood for themselves can hold
 * a bare number, a user-added model does, and a partially written entry can
 * hold an object whose number never made it in. None of those may reach the
 * screen as `undefined%`, and a bare number is no lie about its source —
 * it is shown without a note, never with one.
 */
export function asReading(reading?: Measurement | number | null): Measurement | undefined {
  if (typeof reading === 'number') {
    return Number.isFinite(reading) ? { value: reading } : undefined;
  }
  if (!reading) return undefined;
  return measurementValue(reading) !== undefined ? reading : undefined;
}

/** Whatever a layer below the catalogue wrote for one benchmark key. */
export type StoredReading = Measurement | number | undefined;

/** Whatever a layer below the catalogue wrote for the whole map. */
export type StoredReadings = {
  [K in keyof ModelBenchmarks]: StoredReading;
};

/** Every benchmark map passed through the one shape a reading can take. */
export function settledReadings(
  benchmarks?: StoredReadings | null
): ModelBenchmarks {
  const settled: ModelBenchmarks = {};
  for (const [key, reading] of Object.entries(benchmarks ?? {}) as [keyof ModelBenchmarks, StoredReading][]) {
    const asShape = asReading(reading);
    if (asShape) settled[key] = asShape;
  }
  return settled;
}

/** Whether the reading has enough behind it to be shown as fact. */
export function isSourced(measurement?: Measurement): boolean {
  return Boolean(measurement?.sourceId || measurement?.source);
}
