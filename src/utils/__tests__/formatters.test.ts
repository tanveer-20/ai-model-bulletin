import { describe, expect, it } from 'vitest';
import {
  cleanPriceNumber,
  formatContextWindow,
  formatPricingPair,
  formatTokenPrice,
  normalizeTokenPrice,
} from '../formatters';

describe('cleanPriceNumber', () => {
  it('removes IEEE-754 noise from a per-1M price', () => {
    expect(cleanPriceNumber(0.09999999999999999)).toBe(0.1);
    expect(cleanPriceNumber(0.049999999999999996)).toBe(0.05);
    expect(cleanPriceNumber(0.6799999999999999)).toBe(0.68);
  });

  it('rounds to at most 4 decimal places', () => {
    expect(cleanPriceNumber(0.123456789)).toBe(0.1235);
  });

  it('treats null, undefined and NaN as zero', () => {
    expect(cleanPriceNumber(null)).toBe(0);
    expect(cleanPriceNumber(undefined)).toBe(0);
    expect(cleanPriceNumber(Number.NaN)).toBe(0);
  });
});

describe('normalizeTokenPrice', () => {
  it('converts a per-token price into a clean per-1M price', () => {
    expect(normalizeTokenPrice('0.0000001')).toBe(0.1);
    expect(normalizeTokenPrice('0.00000005')).toBe(0.05);
    expect(normalizeTokenPrice('0.00000068')).toBe(0.68);
  });

  it('accepts numbers as well as strings', () => {
    expect(normalizeTokenPrice(0.000004)).toBe(4);
  });

  it('returns zero for free, missing, negative and non-numeric prices', () => {
    expect(normalizeTokenPrice('0')).toBe(0);
    expect(normalizeTokenPrice(undefined)).toBe(0);
    expect(normalizeTokenPrice(null)).toBe(0);
    expect(normalizeTokenPrice('-0.5')).toBe(0);
    expect(normalizeTokenPrice('not-a-number')).toBe(0);
  });
});

describe('formatTokenPrice', () => {
  it('renders whole dollar amounts without decimals', () => {
    expect(formatTokenPrice(1)).toBe('1');
    expect(formatTokenPrice(3)).toBe('3');
    expect(formatTokenPrice(10)).toBe('10');
  });

  it('renders standard prices with two decimals', () => {
    expect(formatTokenPrice(0.1)).toBe('0.10');
    expect(formatTokenPrice(0.5)).toBe('0.50');
    expect(formatTokenPrice(2.5)).toBe('2.50');
  });

  it('preserves sub-cent precision', () => {
    expect(formatTokenPrice(0.075)).toBe('0.075');
    expect(formatTokenPrice(0.005)).toBe('0.005');
  });

  it('strips floating point artifacts', () => {
    expect(formatTokenPrice(0.09999999999999999)).toBe('0.10');
  });

  it('renders zero and unknown as "0"', () => {
    expect(formatTokenPrice(0)).toBe('0');
    expect(formatTokenPrice(null)).toBe('0');
    expect(formatTokenPrice(undefined)).toBe('0');
    expect(formatTokenPrice(Number.NaN)).toBe('0');
  });
});

describe('formatPricingPair', () => {
  it('renders an input/output pair', () => {
    expect(formatPricingPair(0.1, 0.5)).toBe('$0.10/$0.50');
  });

  it('honours a custom separator', () => {
    expect(formatPricingPair(0.1, 0.5, ' / ')).toBe('$0.10 / $0.50');
  });

  it('renders a free pair as zeroes', () => {
    expect(formatPricingPair(0, 0)).toBe('$0/$0');
  });
});

describe('formatContextWindow', () => {
  it('renders a one million token window as 1M, not as 1', () => {
    // The card cell used to take the first word of "1 Million tokens (1M)".
    expect(formatContextWindow(1_000_000)).toBe('1M');
    expect(formatContextWindow(2_000_000)).toBe('2M');
  });

  it('renders smaller windows in thousands', () => {
    expect(formatContextWindow(128_000)).toBe('128k');
    expect(formatContextWindow(262_144)).toBe('262k');
  });

  it('keeps one decimal for fractional millions', () => {
    expect(formatContextWindow(1_500_000)).toBe('1.5M');
  });

  it('renders an unknown window as a dash', () => {
    expect(formatContextWindow(0)).toBe('—');
    expect(formatContextWindow(null)).toBe('—');
    expect(formatContextWindow(undefined)).toBe('—');
  });
});
