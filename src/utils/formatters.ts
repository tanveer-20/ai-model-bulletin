/**
 * Utility functions for numeric and token price formatting.
 */

/**
 * Cleans a numeric price to remove IEEE-754 floating-point inaccuracies
 * (e.g., 0.09999999999999999 -> 0.1, 0.049999999999999996 -> 0.05).
 * Keeps up to 4 decimal places for sub-cent pricing precision.
 */
export function cleanPriceNumber(val: number | undefined | null): number {
  if (val == null || isNaN(val)) return 0;
  return Math.round((val + Number.EPSILON) * 10000) / 10000;
}

/**
 * Normalizes a raw per-token cost string/number into a clean per-1M-tokens price.
 * Solves the floating point error when multiplying small fractions by 1,000,000.
 * Example: '0.0000001' * 1,000,000 becomes 0.1 rather than 0.09999999999999999.
 */
export function normalizeTokenPrice(rawCostPerToken: string | number | undefined | null): number {
  if (!rawCostPerToken) return 0;
  const num = typeof rawCostPerToken === 'string' ? parseFloat(rawCostPerToken) : rawCostPerToken;
  if (isNaN(num) || num <= 0) return 0;
  return cleanPriceNumber(num * 1000000);
}

/**
 * Formats a token price per 1M tokens cleanly for display in the UI.
 * - Handles integers cleanly (e.g. 1 -> '1', 3 -> '3', 10 -> '10')
 * - Formats standard cent/dime values with 2 decimals (e.g. 0.1 -> '0.10', 0.5 -> '0.50', 2.5 -> '2.50')
 * - Preserves micro-cent precision without overflowing (e.g. 0.075 -> '0.075', 0.005 -> '0.005')
 * - Strips any IEEE-754 precision artifacts (e.g. 0.09999999999999999 -> '0.10')
 */
export function formatTokenPrice(price: number | undefined | null): string {
  if (price == null || isNaN(price)) return '0';
  if (price === 0) return '0';

  const clean = cleanPriceNumber(price);
  if (clean === 0) return '0';

  // Integer dollar amounts (e.g. $1, $2, $10, $15)
  if (clean >= 1 && Number.isInteger(clean)) {
    return clean.toString();
  }

  // Standard pricing >= 1 cent ($0.01 to $99.99)
  if (clean >= 0.01) {
    const str = clean.toString();
    const decimals = str.split('.')[1] || '';
    if (decimals.length <= 2) {
      return clean.toFixed(2);
    }
    // Sub-cent granularity (e.g. 0.075)
    return clean.toFixed(Math.min(decimals.length, 4));
  }

  // Micro-pricing (< $0.01, e.g. 0.005)
  return clean.toFixed(4).replace(/\.?0+$/, '');
}

/**
 * Formats a pair of input/output token prices per 1M tokens.
 * Example: formatPricingPair(0.1, 0.5) -> '$0.10/$0.50'
 * Example: formatPricingPair(0.1, 0.5, ' / ') -> '$0.10 / $0.50'
 */
export function formatPricingPair(
  inputPer1M: number | undefined | null,
  outputPer1M: number | undefined | null,
  separator: string = '/'
): string {
  return `$${formatTokenPrice(inputPer1M)}${separator}$${formatTokenPrice(outputPer1M)}`;
}

/**
 * Formats a token price that may not have been published.
 *
 * A model whose price is not published has no price. Writing `$0` for it
 * would say the model is free, which is a different claim, and a wrong one.
 */
export function formatPublishedPrice(price: number | undefined | null): string {
  if (price == null || isNaN(price)) return '—';
  return `$${formatTokenPrice(price)}`;
}

/**
 * Formats a pair of token prices, or says plainly that there is no price.
 */
export function formatPublishedPricePair(
  inputPer1M: number | undefined | null,
  outputPer1M: number | undefined | null,
  separator: string = '/'
): string {
  if (inputPer1M == null || outputPer1M == null || isNaN(inputPer1M) || isNaN(outputPer1M)) {
    return '—';
  }
  return formatPricingPair(inputPer1M, outputPer1M, separator);
}

/**
 * Formats a context window as a compact label.
 *
 * The card cell used to take the first word of the display string, which
 * turned "1 Million tokens (1M)" into "1".
 */
export function formatContextWindow(tokens: number | undefined | null): string {
  if (!tokens || tokens <= 0) return '—';
  if (tokens >= 1_000_000) {
    const millions = tokens / 1_000_000;
    // Rounded down: 1,048,576 and 1,050,000 are both "1M", never "1.1M".
    const rounded = Math.floor(millions * 10 + 1e-9) / 10;
    return `${Number.isInteger(rounded) ? rounded : rounded.toFixed(1)}M`;
  }
  return `${Math.round(tokens / 1000)}k`;
}
