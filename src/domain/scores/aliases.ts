/**
 * Published names that no rule should guess at.
 *
 * The left side is a source's name for a model, without its setting. The
 * right side is the OpenRouter id of the same release, or null when the name
 * looks like one of ours and is not. Each line was checked by hand against
 * the source's release date for the model or its Hugging Face repository.
 */
export const SCORE_ALIASES: Record<string, string | null> = {
  'Amazon Ergo': 'amazon/ergo-1.0',
  Ergo: 'amazon/ergo-1.0',
  'muse-ember-1.0': 'meta/muse-ember',
  'muse-wonder-1.0': 'meta/muse-wonder',
  'Muse Glimmer': 'meta/muse-glimmer-30b',
  'Muse-Glimmer-1.5-30B': 'meta/muse-glimmer-1.5',
  'Muse-Spark-Open-816B-A42B': 'meta/muse-spark-open',
  'nemotron-3-ultra': 'nvidia/nemotron-3-ultra-550b-a55b',
  'qwen3.5-flash': 'qwen/qwen3.5-flash-02-23',
  'Qwen 3.5 Flash (hosted 35B-A3B)': 'qwen/qwen3.5-flash-02-23',
  'Mistral 5 Flash Preview': 'mistralai/mistral-5-flash',
  'mistral-5-0-flash': 'mistralai/mistral-5-flash',
  'Mistral 5 Nano Preview': 'mistralai/mistral-5-nano',
  'mistral-5-0-nano': 'mistralai/mistral-5-nano',
  // Epoch calls the version of 6 October "Preview", and that is the one listed here.
  // Its plain "Mistral Large 4" is the open-weight version of 29 October.
  'Mistral Large 4 Preview': 'mistralai/mistral-large-4-0',
  'Mistral Large 4': null,
};
