/**
 * Routing.
 *
 * The application keeps its navigation state in the URL, so a view can be
 * linked to, bookmarked, shared, and reached with the browser's back button.
 * The hash is used rather than the path, because the application is served as
 * static files and would otherwise need a rewrite rule on every host.
 *
 * The interface is deliberately small: `useRoute()` gives the current route
 * and a way to change it, and nothing else in the application needs to know
 * how a route is written down.
 */
import { useCallback, useEffect, useState } from 'react';

export type AppPage = 'models' | 'feed' | 'compare' | 'live' | 'settings';

export type Route =
  | { kind: 'page'; page: AppPage }
  | { kind: 'model'; modelId: string };

const PAGES: AppPage[] = ['models', 'feed', 'compare', 'live', 'settings'];

const isPage = (value: string): value is AppPage => (PAGES as string[]).includes(value);

/** Turn a URL hash into a route. Anything unrecognised is the radar. */
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0];
  const [head, ...rest] = path.split('/').filter(Boolean).map(decodeURIComponent);

  if (!head) return { kind: 'page', page: 'models' };

  if (head === 'models') {
    const modelId = rest[0];
    return modelId ? { kind: 'model', modelId } : { kind: 'page', page: 'models' };
  }

  if (isPage(head)) return { kind: 'page', page: head };

  return { kind: 'page', page: 'models' };
}

/** Turn a route into a URL hash. */
export function formatHash(route: Route): string {
  if (route.kind === 'model') return `#/models/${encodeURIComponent(route.modelId)}`;
  return `#/${route.page}`;
}

export function useRoute() {
  const [route, setRoute] = useState<Route>(() =>
    parseHash(typeof window === 'undefined' ? '' : window.location.hash)
  );

  useEffect(() => {
    const onHashChange = () => setRoute(parseHash(window.location.hash));
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = useCallback((next: Route, options?: { replace?: boolean }) => {
    const hash = formatHash(next);
    if (window.location.hash === hash) {
      setRoute(next);
      return;
    }
    if (options?.replace) {
      window.history.replaceState(null, '', hash);
      setRoute(next);
    } else {
      window.location.hash = hash;
    }
  }, []);

  return { route, navigate };
}
