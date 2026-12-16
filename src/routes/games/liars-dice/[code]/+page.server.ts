import { error, redirect } from '@sveltejs/kit';
import { isRoomCode, type RoomLookup } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals, url }) => {
  const code = params.code.toUpperCase();
  if (code !== params.code) redirect(308, `/games/liars-dice/${code}/`);
  if (!isRoomCode(code)) error(404, 'There is no room with that code.');

  // 409 if the game started without this user
  const result = await api<RoomLookup>(`/api/dice/rooms/${code}`, { token: locals.token });
  if (!result.ok) error(result.status, apiMessage(result, 'Could not load this room.'));

  if ('room' in result.data && !locals.user) {
    redirect(303, `/login/?next=${encodeURIComponent(url.pathname)}`);
  }

  return { code, lookup: result.data };
};
