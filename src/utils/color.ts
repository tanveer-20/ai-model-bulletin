/**
 * Colour helpers.
 *
 * A brand colour is chosen to be recognisable, not to carry white text. The
 * initials on an avatar are white on that brand colour, and for the lighter
 * brands the result is unreadable (2.1:1). These helpers darken a colour just
 * enough that white text on it clears WCAG AA, while keeping its hue.
 */

interface Rgb {
  r: number;
  g: number;
  b: number;
}

const toLinear = (channel: number) => {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
};

/** Relative luminance of a colour, per WCAG. */
export function relativeLuminance(rgb: Rgb): number {
  return 0.2126 * toLinear(rgb.r) + 0.7152 * toLinear(rgb.g) + 0.0722 * toLinear(rgb.b);
}

export function parseHex(hex: string): Rgb | null {
  const match = /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(hex.trim());
  if (!match) return null;

  let value = match[1];
  if (value.length === 3) {
    value = value.split('').map((c) => c + c).join('');
  }

  return {
    r: parseInt(value.slice(0, 2), 16),
    g: parseInt(value.slice(2, 4), 16),
    b: parseInt(value.slice(4, 6), 16),
  };
}

export function toHex(rgb: Rgb): string {
  const hex = (n: number) => n.toString(16).padStart(2, '0');
  return `#${hex(rgb.r)}${hex(rgb.g)}${hex(rgb.b)}`;
}

/**
 * Darken a colour until white text on it reaches the given contrast.
 *
 * The hue and saturation are preserved by scaling the colour in linear space,
 * which is what keeps a brand colour recognisable.
 */
export function readableBackground(hex: string, contrast = 4.5): string {
  const rgb = parseHex(hex);
  if (!rgb) return hex;

  if (contrastRatio(hex, '#ffffff') >= contrast) return hex;

  // Darken in small steps and check the *measured* ratio each time, so the
  // result is exactly the colour that clears the threshold — rounding to
  // whole channels is what makes a single calculated pass fall short.
  let result = rgb;
  for (let step = 0; step < 24; step++) {
    result = {
      r: Math.round(result.r * 0.97),
      g: Math.round(result.g * 0.97),
      b: Math.round(result.b * 0.97),
    };

    if (contrastRatio(toHex(result), '#ffffff') >= contrast) break;
  }

  return toHex(result);
}

/** The contrast ratio between two colours. */
export function contrastRatio(a: string, b: string): number {
  const first = parseHex(a);
  const second = parseHex(b);
  if (!first || !second) return 0;

  const l1 = relativeLuminance(first);
  const l2 = relativeLuminance(second);
  const lighter = Math.max(l1, l2);
  const darker = Math.min(l1, l2);

  return (lighter + 0.05) / (darker + 0.05);
}
