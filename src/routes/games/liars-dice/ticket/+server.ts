import { error, json } from '@sveltejs/kit';
import type { SocketTicket } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import { socketUrl } from '$lib/server/socket';
import type { RequestHandler } from './$types';

// The session cookie is httpOnly, so the browser gets its socket ticket here.
// Used by the Liar's Dice rooms and by /chat.
export const POST: RequestHandler = async ({ locals }) => {
  if (!locals.token) error(401, 'Log in to play');

  const result = await api<SocketTicket>('/api/dice/tickets', { method: 'POST', token: locals.token });
  if (!result.ok) error(result.status, apiMessage(result, 'Could not get a ticket'));

  return json({ ticket: result.data.ticket, url: socketUrl() }, { headers: { 'Cache-Control': 'no-store' } });
};
