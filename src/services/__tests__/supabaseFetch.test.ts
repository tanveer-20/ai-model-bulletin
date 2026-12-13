import { afterEach, describe, expect, it, vi } from 'vitest';
import { fetchWithTimeout } from '../../supabaseFetch';

describe('fetchWithTimeout', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('aborts a request the network never answers, so callers are not held forever', async () => {
    // A request to a blocked host stayed "pending" with no timeout, and the
    // catalogue sync awaited it inside Promise.all.
    vi.useFakeTimers();
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(init.signal?.reason));
          })
      )
    );

    const pending = fetchWithTimeout('https://example.supabase.co/rest/v1/models', {}, 1000);
    const assertion = expect(pending).rejects.toBeDefined();
    await vi.advanceTimersByTimeAsync(1000);
    await assertion;
  });

  it('still honours the caller’s own abort signal', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn(
        (_input: RequestInfo | URL, init?: RequestInit) =>
          new Promise<Response>((_resolve, reject) => {
            init?.signal?.addEventListener('abort', () => reject(new Error('aborted by caller')));
          })
      )
    );
    const controller = new AbortController();
    const pending = fetchWithTimeout('https://example.supabase.co', { signal: controller.signal }, 60_000);
    controller.abort();
    await expect(pending).rejects.toThrow('aborted by caller');
  });
});
