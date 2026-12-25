import { flushSync } from 'react-dom';

/** Whether the reader asked for less motion. */
export const prefersCalm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const onScreen = (element: Element) => {
  const box = element.getBoundingClientRect();
  return box.bottom > 0 && box.top < window.innerHeight && box.right > 0 && box.left < window.innerWidth;
};

/** The logo a release's sheet grows out of: the one pressed, else any copy in view. */
function sourceLogo(id: string): HTMLElement | null {
  const selector = `[data-logo-of="${CSS.escape(id)}"]`;
  const pressed = document.activeElement?.closest('[data-release-id]')?.querySelector<HTMLElement>(selector);
  if (pressed && onScreen(pressed)) return pressed;
  return [...document.querySelectorAll<HTMLElement>(selector)].find(onScreen) ?? null;
}

let running: ViewTransition | null = null;

/**
 * Change the page, carrying one release's logo from where it was to where it
 * goes. `way` says which end of the change the list is at.
 *
 * A new change skips whatever is still playing: motion never makes the reader
 * wait.
 */
export function carryLogo(id: string, way: 'open' | 'close', change: () => void | Promise<void>): void {
  running?.skipTransition();
  if (!document.startViewTransition || prefersCalm() || document.hidden) {
    void change();
    return;
  }

  let logo = way === 'open' ? sourceLogo(id) : null;
  if (logo) logo.style.viewTransitionName = 'logo';

  const transition = document.startViewTransition(async () => {
    if (logo) logo.style.viewTransitionName = '';
    const waiting = flushSync(change);
    if (waiting) await waiting;
    if (way === 'close') {
      logo = sourceLogo(id);
      if (logo) logo.style.viewTransitionName = 'logo';
    }
  });
  running = transition;
  transition.ready.catch(() => {});
  void transition.finished.finally(() => {
    if (logo) logo.style.viewTransitionName = '';
    if (running === transition) running = null;
  });
}
