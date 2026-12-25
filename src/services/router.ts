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

export type Route = { kind: 'page'; page: AppPage } | { kind: 'model'; modelId: string };

const PAGES: AppPage[] = ['models', 'feed', 'compare', 'live', 'settings'];

const isPage = (value: string): value is AppPage => (PAGES as string[]).includes(value);

/** A half-typed link such as `#/models/%` is read as it stands rather than thrown at. */
function decode(part: string): string {
  try {
    return decodeURIComponent(part);
  } catch {
    return part;
  }
}

/** Turn a URL hash into a route. Anything unrecognised is the radar. */
export function parseHash(hash: string): Route {
  const path = hash.replace(/^#\/?/, '').split('?')[0];
  const [head, ...rest] = path.split('/').filter(Boolean).map(decode);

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

interface Place {
  route: Route;
  /**
   * The page a release was opened over, kept in that history entry so Back,
   * Forward and reload find it again. Null when the release was reached by a
   * link: the entry before it is then not ours to go back to.
   */
  over: AppPage | null;
}

function currentPlace(): Place {
  if (typeof window === 'undefined') return { route: { kind: 'page', page: 'models' }, over: null };
  const route = parseHash(window.location.hash);
  const over: unknown = window.history.state?.over;
  return { route, over: route.kind === 'model' && typeof over === 'string' && isPage(over) ? over : null };
}

const samePlace = (a: Place, b: Place) => formatHash(a.route) === formatHash(b.route) && a.over === b.over;

export function useRoute() {
  const [place, setPlace] = useState<Place>(currentPlace);

  const read = useCallback(() => {
    const next = currentPlace();
    setPlace((current) => (samePlace(current, next) ? current : next));
  }, []);

  useEffect(() => {
    window.addEventListener('popstate', read);
    window.addEventListener('hashchange', read);
    return () => {
      window.removeEventListener('popstate', read);
      window.removeEventListener('hashchange', read);
    };
  }, [read]);

  /** Go somewhere. The route changes at once, so a view transition can capture where it leads. */
  const navigate = useCallback(
    (next: Route, options?: { replace?: boolean }) => {
      const here = currentPlace();
      const hash = formatHash(next);
      if (window.location.hash !== hash) {
        const over = next.kind === 'page' ? null : here.route.kind === 'page' ? here.route.page : here.over;
        const state = over ? { over } : null;
        if (options?.replace) window.history.replaceState(state, '', hash);
        else window.history.pushState(state, '', hash);
      }
      read();
    },
    [read]
  );

  /**
   * Close the release that is open. One opened from a page goes back to it, so
   * the browser's Back button does not reopen the release; one reached by a
   * link is replaced.
   */
  const closeRelease = useCallback(() => {
    const { route, over } = currentPlace();
    if (route.kind !== 'model') return;
    if (!over) {
      navigate({ kind: 'page', page: 'models' }, { replace: true });
      return;
    }
    setPlace({ route: { kind: 'page', page: over }, over: null });
    window.history.back();
  }, [navigate]);

  const { route, over } = place;
  /** The page on screen: the route itself, or what lies under an open release. */
  const page: AppPage = route.kind === 'page' ? route.page : (over ?? 'models');

  return { route, page, navigate, closeRelease };
}
