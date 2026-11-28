import { error } from '@sveltejs/kit';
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
 * @param {string} path
 * @param {RequestInit} [init]
 */
export async function request(path, init = {}) {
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

/**
 * The API's error sentence, or a fallback when it didn't send one. A 5xx with
 * no sentence came from Render rather than the API, which means it's asleep.
 */
export function apiMessage(result, fallback) {
  if (result.data?.error) return result.data.error;
  return result.status >= 500 ? ASLEEP : fallback;
}
