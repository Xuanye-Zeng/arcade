import { error, json } from '@sveltejs/kit';
import type { SocketTicket } from '@xuanye-zeng/arcade-core';
import { env } from '$env/dynamic/private';
import { api, apiMessage } from '$lib/server/api';
import type { RequestHandler } from './$types';

// The session cookie is httpOnly, so the browser gets its socket ticket here.
export const POST: RequestHandler = async ({ locals }) => {
  if (!locals.token) error(401, 'Log in to play');

  const result = await api<SocketTicket>('/api/dice/tickets', { method: 'POST', token: locals.token });
  if (!result.ok) error(result.status, apiMessage(result, 'Could not get a ticket'));

  const url = new URL('/ws', env.API_URL);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';

  return json({ ticket: result.data.ticket, url: url.href }, { headers: { 'Cache-Control': 'no-store' } });
};
