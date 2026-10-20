import type { OpenRouterModel } from './openrouter';

/**
 * The raw source read.
 *
 * No fallback data lives here: a caller that cannot reach the source must be
 * able to tell the difference between "there is nothing new" and "we could
 * not look". The browser's offline sample is applied by the adapter that
 * needs it, not by the fetch itself.
 */
export async function fetchOpenRouterModels(timeoutMs = 15_000): Promise<OpenRouterModel[]> {
  const response = await fetch('https://openrouter.ai/api/v1/models', {
    signal: AbortSignal.timeout(timeoutMs),
  });

  if (!response.ok) {
    throw new Error(`OpenRouter responded with ${response.status}`);
  }

  const json = (await response.json()) as { data?: OpenRouterModel[] };
  return json.data ?? [];
}
