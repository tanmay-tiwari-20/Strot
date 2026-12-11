'use client';

import { useEffect, useState } from 'react';

export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

export const errorMessage = (error: unknown) => error instanceof Error ? error.message : 'Something went wrong. Try again.';

export async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, { cache: 'no-store', ...options, headers: {
    ...(options?.body && { 'Content-Type': 'application/json' }),
    ...options?.headers,
  } });
  const body = await res.json().catch(() => undefined);
  if (!res.ok) throw new RequestError(typeof body?.error === 'string' ? body.error : 'Could not complete this request.', res.status);
  if (body === undefined) throw new RequestError('The server returned an unexpected response.', res.status);
  return body as T;
}

export function useJson<T>(url: string | null) {
  const [revision, setRevision] = useState(0);
  const [result, setResult] = useState<{ url: string; data?: T; error?: RequestError }>();
  useEffect(() => {
    if (!url) return;
    const controller = new AbortController();
    requestJson<T>(url, { signal: controller.signal })
      .then(data => setResult({ url, data }))
      .catch(error => {
        if (!controller.signal.aborted) setResult({ url, error: error instanceof RequestError ? error : new RequestError(errorMessage(error), 0) });
      });
    return () => controller.abort();
  }, [url, revision]);
  const matching = url != null && result?.url === url ? result : undefined;
  return {
    data: matching?.data,
    error: matching?.error,
    loading: url != null && !matching,
    reload: () => setRevision(value => value + 1),
  };
}
