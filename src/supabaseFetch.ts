/**
 * The fetch the Supabase client uses.
 *
 * On a network that accepts the connection to the Supabase host but never
 * completes it, a request stays pending for as long as the browser allows.
 * The catalogue sync awaited such a request inside `Promise.all`, and the
 * Feed waited on another; every caller inherited the hang. Each request is
 * therefore given a deadline, after which it fails like any other network
 * error and the caller's own fallback takes over.
 */
export const SUPABASE_REQUEST_TIMEOUT_MS = 10_000;

function combine(signals: AbortSignal[]): AbortSignal {
  if (typeof AbortSignal.any === 'function') return AbortSignal.any(signals);
  const controller = new AbortController();
  for (const signal of signals) {
    if (signal.aborted) {
      controller.abort(signal.reason);
      break;
    }
    signal.addEventListener('abort', () => controller.abort(signal.reason), { once: true });
  }
  return controller.signal;
}

export function fetchWithTimeout(
  input: RequestInfo | URL,
  init: RequestInit = {},
  timeoutMs: number = SUPABASE_REQUEST_TIMEOUT_MS
): Promise<Response> {
  const deadline = new AbortController();
  const timer = setTimeout(
    () => deadline.abort(new DOMException(`Request timed out after ${timeoutMs}ms`, 'TimeoutError')),
    timeoutMs
  );
  const signal = init.signal ? combine([init.signal, deadline.signal]) : deadline.signal;
  return fetch(input, { ...init, signal }).finally(() => clearTimeout(timer));
}
