import type { ApiError } from '@panca-talent/shared';

export class ApiRequestError extends Error {
  constructor(public status: number, public body: ApiError) {
    super(body.error);
  }
}

/** fetch wrapper for /api: JSON in/out, throws ApiRequestError on non-2xx. */
export async function api<T>(path: string, init: { method?: string; body?: unknown } = {}): Promise<T> {
  const hasBody = init.body !== undefined;
  const res = await fetch(`/api${path}`, {
    method: init.method ?? 'GET',
    headers: hasBody ? { 'content-type': 'application/json' } : undefined,
    body: hasBody ? JSON.stringify(init.body) : undefined,
  });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new ApiRequestError(res.status, data ?? { error: 'Terjadi kesalahan' });
  return data as T;
}

/** Error + issue messages from any thrown value, for display. */
export function errorMessages(e: unknown): string[] {
  if (e instanceof ApiRequestError) return [e.message, ...(e.body.issues ?? []).map((i) => i.message)];
  if (e instanceof Error) return [e.message === 'Failed to fetch' ? 'Tidak dapat terhubung ke server' : e.message];
  return ['Terjadi kesalahan'];
}
