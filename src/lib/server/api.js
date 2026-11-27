import { error } from '@sveltejs/kit';
import { env } from '$env/dynamic/private';

// Everything in $lib/server is off-limits to browser code, which is what keeps
// every call to the API on the SvelteKit server.

/**
 * A raw fetch to the API. Only a network failure throws, as a 503.
 * @param {string} path
 * @param {RequestInit} [init]
 */
export async function request(path, init = {}) {
  try {
    return await fetch(`${env.API_URL}${path}`, init);
  } catch (err) {
    console.error(`API ${init.method ?? 'GET'} ${path} failed:`, err);
    error(
      503,
      "The game server isn't answering. On the free plan it sleeps when nobody is using it, so give it a minute and try again."
    );
  }
}

/**
 * Calls the API and reads the JSON answer. Returns { ok, status, data } for
 * any status, 4xx included, so each page decides what an error means there.
 * @param {string} path
 * @param {{ method?: string, token?: string | null, body?: unknown }} [options]
 */
export async function api(path, { method = 'GET', token = null, body } = {}) {
  /** @type {Record<string, string>} */
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;

  /** @type {BodyInit | undefined} */
  let payload;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  const response = await request(path, { method, headers, body: payload });
  const data = await response.json().catch(() => null);
  return { ok: response.ok, status: response.status, data };
}

/** The API's error sentence, or a fallback when it didn't send one. */
export function apiMessage(result, fallback) {
  return result.data?.error ?? fallback;
}
