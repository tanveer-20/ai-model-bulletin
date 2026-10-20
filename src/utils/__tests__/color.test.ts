import { describe, expect, it } from 'vitest';
import { contrastRatio, parseHex, readableBackground, relativeLuminance } from '../color';

describe('parseHex', () => {
  it('reads three and six digit hex colours', () => {
    expect(parseHex('#ffffff')).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseHex('f00')).toEqual({ r: 255, g: 0, b: 0 });
    expect(parseHex('#3B82F6')).toEqual({ r: 59, g: 130, b: 246 });
  });

  it('returns null for anything that is not a hex colour', () => {
    expect(parseHex('rebeccapurple')).toBeNull();
    expect(parseHex('#12345')).toBeNull();
  });
});

describe('readableBackground', () => {
  it('keeps a colour that already carries white text well', () => {
    // Dark enough already — left exactly as it is.
    expect(readableBackground('#047857')).toBe('#047857');
    expect(readableBackground('#0f172a')).toBe('#0f172a');
  });

  it('darkens a colour that is just short of AA', () => {
    // #10a37f is 4.4:1 with white — close, but not enough.
    const darkened = readableBackground('#10a37f');
    expect(darkened).not.toBe('#10a37f');
    expect(contrastRatio(darkened, '#ffffff')).toBeGreaterThanOrEqual(4.5);
  });

  it('darkens a light brand colour until white text clears AA', () => {
    for (const brand of ['#ff9900', '#f97316', '#3b82f6', '#fbbf24', '#22d3ee']) {
      const darkened = readableBackground(brand);
      expect(contrastRatio(darkened, '#ffffff')).toBeGreaterThanOrEqual(4.5);
    }
  });

  it('keeps the hue recognisable', () => {
    const darkened = parseHex(readableBackground('#ff9900'))!;
    const original = parseHex('#ff9900')!;

    // The red channel stays dominant, as it is in the original.
    expect(darkened.r).toBeGreaterThan(darkened.g);
    expect(darkened.g).toBeGreaterThan(darkened.b);
    expect(original.r).toBeGreaterThan(original.g);
  });

  it('leaves an unparseable colour alone', () => {
    expect(readableBackground('not-a-colour')).toBe('not-a-colour');
  });
});

describe('relativeLuminance', () => {
  it('is 1 for white and 0 for black', () => {
    expect(relativeLuminance({ r: 255, g: 255, b: 255 })).toBeCloseTo(1, 3);
    expect(relativeLuminance({ r: 0, g: 0, b: 0 })).toBeCloseTo(0, 3);
  });
});
