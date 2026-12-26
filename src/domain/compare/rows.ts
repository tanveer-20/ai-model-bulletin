import type { ModelEntry } from '../../types/model';
import { formatContextWindow } from '../../utils/formatters';
import { formatTokenPrice } from '../../utils/formatters';
import { syncState } from '../catalog/legacy';

/**
 * The shape of a comparison.
 *
 * The showdown used to be three cards side by side, each with its own stack of
 * values. Reading it meant holding one card's price in your head while
 * looking at the next. A comparison is a *table*: the attributes are the rows
 * and the models are the columns, so every value has somewhere to line up.
 *
 * The rows are data rather than markup, so the rules (which value wins a row,
 * what an unknown value looks like) are testable without rendering anything.
 * Benchmarks have rules of their own, in `scoreRows.ts`.
 */

export type CompareRowKind = 'text' | 'price' | 'number' | 'links';

export interface CompareRow {
  key: string;
  group: string;
  label: string;
  kind: CompareRowKind;
  /** The value for a model, or null when it is unknown. */
  value: (model: ModelEntry) => string | number | null;
  /** For numbers: does a bigger number win the row? */
  higherIsBetter?: boolean;
  /** How a number is written out. */
  format?: (value: number) => string;
  /** The explanation shown when the value is unknown. */
  unknownNote?: string;
}

export interface CompareCell {
  text: string;
  /** A number, when the value can take part in a comparison. */
  numeric: number | null;
  /** Whether this cell wins its row. */
  winner: boolean;
  known: boolean;
}

const text = (value: string | null | undefined) => (value ? value.trim() : null);

/**
 * Pick the cell that wins a row.
 *
 * Unknown values never win: a row where one model has no measurement is not a
 * row where that model lost. Equal values are not a win either — a tie is
 * shown as a tie.
 */
export function pickWinner(values: (number | null)[], higherIsBetter = true): number | null {
  const known = values.filter((value): value is number => value !== null && !Number.isNaN(value));
  if (known.length < 2) return null;

  const best = higherIsBetter ? Math.max(...known) : Math.min(...known);
  if (known.filter((value) => value === best).length !== 1) return null;

  return values.indexOf(best);
}

export function buildCompareRows(): CompareRow[] {
  return [
    {
      key: 'stance',
      group: 'Overview',
      label: 'Frontier stance',
      kind: 'text',
      value: (model) => text(model.competesWithFrontier?.stance),
    },
    {
      key: 'creator',
      group: 'Overview',
      label: 'Creator',
      kind: 'text',
      value: (model) => model.creator,
    },
    {
      key: 'released',
      group: 'Overview',
      label: 'Released',
      kind: 'text',
      value: (model) => model.releaseDateFormatted,
    },
    {
      key: 'source',
      group: 'Overview',
      label: 'Source',
      kind: 'text',
      value: (model) => {
        const state = syncState(model);
        if (state === 'live') return 'Live catalogue';
        if (state === 'cached') return 'Cached snapshot';
        return 'Curated';
      },
    },

    {
      key: 'priceIn',
      group: 'Price',
      label: 'Input / 1M tokens',
      kind: 'price',
      higherIsBetter: false,
      value: (model) => model.pricing.inputPer1M ?? null,
      format: (value) => `$${formatTokenPrice(value)}`,
      unknownNote: 'No published price for this release.',
    },
    {
      key: 'priceOut',
      group: 'Price',
      label: 'Output / 1M tokens',
      kind: 'price',
      higherIsBetter: false,
      value: (model) => model.pricing.outputPer1M ?? null,
      format: (value) => `$${formatTokenPrice(value)}`,
      unknownNote: 'No published price for this release.',
    },
    {
      key: 'free',
      group: 'Price',
      label: 'Free access',
      kind: 'text',
      value: (model) => text(model.pricing.freeTierDetails),
      unknownNote: 'No free tier is published for this release.',
    },

    {
      key: 'context',
      group: 'Capability',
      label: 'Context window',
      kind: 'number',
      higherIsBetter: true,
      value: (model) => model.specs.contextWindowTokens,
      format: (value) => formatContextWindow(value),
    },
    {
      key: 'maxOutput',
      group: 'Capability',
      label: 'Max output',
      kind: 'number',
      higherIsBetter: true,
      value: (model) => model.specs.maxOutputTokens ?? null,
      format: (value) => value.toLocaleString('en-US'),
    },
    {
      key: 'architecture',
      group: 'Capability',
      label: 'Architecture',
      kind: 'text',
      value: (model) => text(model.specs.architecture),
    },
    {
      key: 'modality',
      group: 'Capability',
      label: 'Modality',
      kind: 'text',
      value: (model) => text(model.specs.modality),
    },
    {
      key: 'license',
      group: 'Capability',
      label: 'License',
      kind: 'text',
      value: (model) => text(model.specs.license),
    },

    {
      key: 'strengths',
      group: 'Use',
      label: 'Best for',
      kind: 'text',
      value: (model) => (model.bestFor.length ? model.bestFor.join(' · ') : null),
      unknownNote: 'No editorial notes for this release.',
    },
    {
      key: 'links',
      group: 'Use',
      label: 'Links',
      kind: 'links',
      value: () => null,
    },
  ];
}

/** Work out what each cell of a row should show. */
export function buildCells(row: CompareRow, models: ModelEntry[]): CompareCell[] {
  const raw = models.map((model) => {
    const value = row.value(model);
    if (value === null || value === undefined) return { text: '', numeric: null };
    if (typeof value === 'number') return { text: String(value), numeric: value };
    return { text: value, numeric: null };
  });

  const written = raw.map((cell) =>
    typeof cell.numeric === 'number' && row.format ? row.format(cell.numeric) : cell.text
  );

  const best =
    row.kind === 'text' || row.kind === 'links'
      ? null
      : pickWinner(
          raw.map((cell) => cell.numeric),
          row.higherIsBetter !== false
        );
  // Two values that read the same are a tie, whatever their last digits.
  const winnerIndex = best !== null && written.filter((text) => text === written[best]).length === 1 ? best : null;

  return raw.map((cell, index) => {
    const known = cell.text !== '';

    return {
      text: known ? written[index] : '—',
      numeric: cell.numeric,
      winner: index === winnerIndex,
      known,
    };
  });
}

/** The groups, in order, with the rows that belong to each. */
export function groupRows(rows: CompareRow[]): { group: string; rows: CompareRow[] }[] {
  const groups: { group: string; rows: CompareRow[] }[] = [];
  for (const row of rows) {
    const last = groups[groups.length - 1];
    if (last && last.group === row.group) last.rows.push(row);
    else groups.push({ group: row.group, rows: [row] });
  }
  return groups;
}

export function formatPrice(value: number): string {
  return `$${formatTokenPrice(value)}`;
}

export { formatContextWindow };
