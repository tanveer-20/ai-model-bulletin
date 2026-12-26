/**
 * The OpenRouter id of each curated release, so its scores can be found. Two
 * are no longer listed there and keep the id they had. A curated release that
 * is missing here has no score that is certainly its own.
 */
export const CURATED_SOURCE_IDS: Record<string, string> = {
  'gpt-5-6-sol': 'openai/gpt-5.6-sol',
  'gpt-5-6-terra': 'openai/gpt-5.6-terra',
  'gpt-5-6-luna': 'openai/gpt-5.6-luna',
  'gpt-5-5-terra': 'openai/gpt-5.5',
  'claude-fable-5': 'anthropic/claude-fable-5',
  'grok-4-6': 'x-ai/grok-4.6',
  'grok-4-5': 'x-ai/grok-4.5',
  'kimi-k3': 'moonshotai/kimi-k3',
  'kimi-k2-7': 'moonshotai/kimi-k2.7-code',
  'gemini-3-7-flash': 'google/gemini-3.7-flash',
  'gemini-3-5-flash': 'google/gemini-3.5-flash',
  'mistral-3-large': 'mistralai/mistral-large-2512',
  // No longer listed.
  'qwen-3-8-max': 'qwen/qwen3.8-max',
  'deepseek-r1': 'deepseek/deepseek-r1',
};
