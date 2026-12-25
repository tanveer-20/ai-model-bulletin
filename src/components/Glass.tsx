import { useEffect, useId, useRef, useState, type HTMLAttributes } from 'react';

/**
 * Liquid Glass: the material of the controls that float above the page, and of
 * nothing else. In Chromium it bends what is behind its rim, as a lens does;
 * elsewhere it is frosted; and it is solid when the reader asked for less
 * transparency or more contrast (see `.glass` in index.css).
 */

interface UABrands {
  userAgentData?: { brands?: { brand: string }[] };
}

/** Only Chromium runs an SVG filter over a backdrop; others drop the whole declaration. */
const canRefract = () =>
  typeof navigator !== 'undefined' &&
  Boolean((navigator as UABrands).userAgentData?.brands?.some(({ brand }) => brand === 'Chromium')) &&
  !window.matchMedia('(prefers-reduced-transparency: reduce), (prefers-contrast: more), (forced-colors: active)')
    .matches;

/** A displacement map: still in the middle, bending toward the centre in a band at the rim. */
function lensMap(width: number, height: number, band: number): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;

  const image = context.createImageData(width, height);
  const halfW = width / 2;
  const halfH = height / 2;
  const radius = Math.min(halfW, halfH);

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const fromX = x + 0.5 - halfW;
      const fromY = y + 0.5 - halfH;
      const rimX = Math.max(0, Math.abs(fromX) - (halfW - radius)) * Math.sign(fromX);
      const rimY = Math.max(0, Math.abs(fromY) - (halfH - radius)) * Math.sign(fromY);
      const distance = Math.hypot(rimX, rimY) || 1;
      const depth = Math.max(0, Math.min(1, 1 - (radius - distance) / band));
      const pull = depth * depth * 127;
      const at = (y * width + x) * 4;
      image.data[at] = 128 - (rimX / distance) * pull;
      image.data[at + 1] = 128 - (rimY / distance) * pull;
      image.data[at + 2] = 128;
      image.data[at + 3] = 255;
    }
  }
  context.putImageData(image, 0, 0);
  return canvas.toDataURL();
}

interface Lens {
  width: number;
  height: number;
  map: string;
}

interface GlassProps extends HTMLAttributes<HTMLElement> {
  as?: 'div' | 'nav' | 'span';
  /** How wide the bending rim is, and how far it pulls, in pixels. */
  band?: number;
  pull?: number;
  /** Extra blur after the bend. */
  frost?: string;
}

export function Glass({
  as: Tag = 'div',
  band = 20,
  pull = 58,
  frost = 'blur(3px) saturate(1.7)',
  className = '',
  children,
  style,
  ...rest
}: GlassProps) {
  const id = `lens-${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const own = useRef<HTMLDivElement>(null);
  const [lens, setLens] = useState<Lens | null>(null);

  useEffect(() => {
    const element = own.current;
    if (!element || !canRefract()) return;
    const observer = new ResizeObserver(() => {
      const width = element.offsetWidth;
      const height = element.offsetHeight;
      if (!width || !height) return;
      const map = lensMap(width, height, band);
      if (map) setLens({ width, height, map });
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [band]);

  return (
    <Tag
      ref={own}
      className={`glass ${className}`}
      style={lens ? { ...style, backdropFilter: `url(#${id}) ${frost}` } : style}
      {...rest}
    >
      {lens && (
        <svg className="lens-def" width="0" height="0" aria-hidden="true" colorInterpolationFilters="sRGB">
          <filter
            id={id}
            x="0"
            y="0"
            width={lens.width}
            height={lens.height}
            filterUnits="userSpaceOnUse"
            primitiveUnits="userSpaceOnUse"
          >
            <feImage
              href={lens.map}
              x="0"
              y="0"
              width={lens.width}
              height={lens.height}
              preserveAspectRatio="none"
              result="map"
            />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={pull} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </Tag>
  );
}
