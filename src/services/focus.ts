/**
 * Pressing "Remove" takes the button away with its row, and focus would fall
 * back to the top of the page. It goes to the next button of the same kind
 * instead, or to the page's heading when none is left.
 */
export function keepFocus(button: HTMLElement, peers: string): void {
  const index = [...document.querySelectorAll<HTMLElement>(peers)].indexOf(button);
  requestAnimationFrame(() => {
    if (button.isConnected && !button.matches(':disabled')) return;
    const left = document.querySelectorAll<HTMLElement>(peers);
    const next = left[Math.min(Math.max(index, 0), left.length - 1)] ?? document.querySelector<HTMLElement>('main h1');
    if (!next) return;
    if (next.matches('h1')) next.tabIndex = -1;
    next.focus({ preventScroll: true });
  });
}
