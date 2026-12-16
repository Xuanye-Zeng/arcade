import { error } from '@sveltejs/kit';
import type { ApiError } from '@xuanye-zeng/arcade-core';
import { env } from '$env/dynamic/private';

// Everything in $lib/server is off-limits to browser code, which is what keeps
// every call to the API on the SvelteKit server.

const ASLEEP =
  "The game server isn't answering. On the free plan it sleeps when nobody is using it, so give it a minute and try again.";

// On Render's free plan the API sleeps after 15 minutes without traffic.
// While it starts back up, Render's proxy can answer with one of these
// instead of passing the request on.
const WAKING_UP = new Set([502, 503, 504]);
// A full cold start can take close to a minute, so keep trying that long.
const RETRIES = 12;
const RETRY_DELAY_MS = 5000;

/**
 * A raw fetch to the API. Only a network failure throws, as a 503.
 *
 * Reads are retried for up to a minute while the API wakes up, so a cold start looks
 * like a slow page instead of an error. Writes are sent once: a shot that timed
 * out may still have landed, and sending it again would fire twice.
 */
export async function request(path: string, init: RequestInit = {}): Promise<Response> {
  const method = init.method ?? 'GET';
  const retries = method === 'GET' ? RETRIES : 0;

  for (let attempt = 0; ; attempt++) {
    const last = attempt >= retries;
    try {
      const response = await fetch(`${env.API_URL}${path}`, init);
      if (last || !WAKING_UP.has(response.status)) return response;
      console.warn(`API ${method} ${path} answered ${response.status}, trying again`);
    } catch (err) {
      console.error(`API ${method} ${path} failed:`, err);
      if (last) error(503, ASLEEP);
    }
    await new Promise((resolve) => setTimeout(resolve, RETRY_DELAY_MS));
  }
}

// T is one of the response types from arcade-core.
export type ApiResult<T> =
  | { ok: true; status: number; data: T }
  | { ok: false; status: number; data: ApiError | null };

interface ApiOptions {
  method?: string;
  token?: string | null;
  body?: unknown;
}

function isApiError(value: unknown): value is ApiError {
  return typeof value === 'object' && value !== null && typeof (value as ApiError).error === 'string';
}

/**
 * Calls the API and reads the JSON answer. Returns { ok, status, data } for
 * any status, 4xx included, so each page decides what an error means there.
 */
export async function api<T>(path: string, { method = 'GET', token = null, body }: ApiOptions = {}): Promise<ApiResult<T>> {
  const headers: Record<string, string> = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await request(path, { method, headers, body: payload });
  const data: unknown = await response.json().catch(() => null);

  if (response.ok) return { ok: true, status: response.status, data: data as T };
  return { ok: false, status: response.status, data: isApiError(data) ? data : null };
}

/**
 * The API's error sentence, or a fallback when it didn't send one. A 5xx with
 * no sentence came from Render rather than the API, which means it's asleep.
 */
export function apiMessage(result: ApiResult<unknown>, fallback: string): string {
  if (!result.ok && result.data) return result.data.error;
  return result.status >= 500 ? ASLEEP : fallback;
}
