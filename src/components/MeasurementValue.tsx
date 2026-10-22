import { measurementValue, provenanceNote } from '../domain/measurements';
import type { Measurement } from '../domain/types';

/**
 * A measurement, and what is known about it.
 *
 * Every figure in the interface goes through here, so the provenance is
 * shown in the same way everywhere: the number, and a note that says which
 * form of the benchmark it is, who published it and when it was read.
 */
export const MeasurementValue: React.FC<{
  measurement?: Measurement;
  /** How the number is written, e.g. `94.6%`. */
  format?: (value: number) => string | number;
  /** What is shown when there is no measurement. */
  fallback?: string;
  className?: string;
}> = ({ measurement, format, fallback = '—', className }) => {
  // A reading is shown only when it can produce a number. A measurement
  // object that never carried one — a shape an older cache writes — says
  // the dash, which is what the table would have said with nothing at all,
  // instead of printing an accident like `undefined%`.
  const value = measurementValue(measurement);
  const note = value !== undefined ? provenanceNote(measurement) : undefined;

  return (
    <span className={className} title={note}>
      {value !== undefined ? (format ? format(value) : value) : fallback}
    </span>
  );
};

/** The note on its own, for places that show the reading beside the number. */
export function MeasurementNote({ measurement }: { measurement?: Measurement }) {
  const note = provenanceNote(measurement);
  if (!note) return null;
  return <span className="u-text-xs u-muted">{note}</span>;
}
