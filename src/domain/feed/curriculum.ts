import type { FeedPost } from './provenance';

/**
 * The bundled curriculum.
 *
 * The articles are a hundred and forty-six long, and they are the single
 * largest thing the application ships: a hundred and eighty kilobytes of
 * text. A reader who never opens the Feed should not pay for it, so the pool
 * is fetched the first time the Feed is opened and kept from then on.
 *
 * The import is dynamic on purpose. A static import here would put the pool
 * in the same chunk as the component that uses it, and both would be fetched
 * with the first paint of the application.
 */
let cached: FeedPost[] | null = null;
let pending: Promise<FeedPost[]> | null = null;

export async function loadCurriculum(): Promise<FeedPost[]> {
  if (cached) return cached;
  if (!pending) {
    pending = import('../../data/feedPosts').then((module) => {
      cached = module.feedPostsPool;
      return cached;
    });
  }
  return pending;
}

/** Whether the pool has already been fetched. */
export function curriculumIsLoaded(): boolean {
  return cached !== null;
}
