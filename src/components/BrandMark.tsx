import { BRANDS, brandForLab, brandForModel, type Brand, type BrandId } from '../domain/brands';
import type { ModelEntry } from '../types/model';

const FILES = import.meta.glob<string>('../assets/logos/*.{svg,webp,png}', {
  query: '?url&no-inline',
  import: 'default',
  eager: true,
});

const urlOf = (brand: Brand) => FILES[`../assets/logos/${brand.file}`];

function Mark({ id }: { id: BrandId }) {
  const brand: Brand = BRANDS[id];
  const url = urlOf(brand);
  if (brand.mono) return <i className="mark-mono" style={{ '--mark': `url("${url}")` } as React.CSSProperties} />;
  return (
    <img src={url} alt="" draggable={false} decoding="async" className={brand.square ? 'mark-square' : undefined} />
  );
}

interface LogoTileProps {
  brand: BrandId | null;
  /** What the initial is taken from when we hold no mark. */
  name: string;
  className?: string;
  /** The release this logo stands for, so it can travel into the sheet. */
  modelId?: string;
}

/**
 * A logo on its tile. The name beside it says whose it is, so the image itself
 * is decorative and hidden from a screen reader.
 */
function LogoTile({ brand, name, className = '', modelId }: LogoTileProps) {
  const known: Brand | null = brand && BRANDS[brand];
  return (
    <span
      className={`logo ${className}`}
      data-plate={known?.plate}
      data-logo-of={modelId}
      style={known?.color ? ({ '--brand': known.color } as React.CSSProperties) : undefined}
      aria-hidden="true"
    >
      {brand ? <Mark id={brand} /> : <b className="logo-initial">{name.trim().charAt(0).toUpperCase()}</b>}
    </span>
  );
}

export const ModelLogo: React.FC<{ model: ModelEntry; className?: string }> = ({ model, className }) => (
  <LogoTile brand={brandForModel(model)} name={model.creator} className={className} modelId={model.id} />
);

/** The logo of a release known only by its name and lab, outside the catalogue. */
export const ReleaseLogo: React.FC<{ name: string; lab: string }> = ({ name, lab }) => (
  <LogoTile brand={brandForModel({ name, creator: lab })} name={lab} />
);

/** A lab's mark at text size, or nothing when we hold none. */
export const LabMark: React.FC<{ lab: string }> = ({ lab }) => {
  const brand = brandForLab(lab);
  return brand ? <LogoTile brand={brand} name={lab} className="logo-inline" /> : null;
};
