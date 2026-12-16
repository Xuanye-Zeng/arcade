import { error, redirect } from '@sveltejs/kit';
import { isRoomCode, type RoomLookup } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import { socketUrl } from '$lib/server/socket';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals, url }) => {
  const code = params.code.toUpperCase();
  if (code !== params.code) redirect(308, `/games/liars-dice/${code}/`);
  if (!isRoomCode(code)) error(404, 'There is no room with that code.');

  const result = await api<RoomLookup>(`/api/dice/rooms/${code}`, { token: locals.token });
  if (!result.ok) error(result.status, apiMessage(result, 'Could not load this room.'));

  const lookup = result.data;
  if (!('room' in lookup)) return { code, lookup, spectating: false, watchUrl: null };

  // Once the game has started, anyone without a seat watches instead of
  // joining, logged in or not. Joining a room that hasn't started needs a login.
  const seated = locals.user !== null && lookup.room.players.some((p) => p.id === locals.user?.id);
  const spectating = lookup.room.status !== 'waiting' && !seated;
  if (!spectating && !locals.user) {
    redirect(303, `/login/?next=${encodeURIComponent(url.pathname)}`);
  }

  return { code, lookup, spectating, watchUrl: spectating ? socketUrl() : null };
};
