import { error, fail, redirect } from '@sveltejs/kit';
import { isRoomCode, type DiceLists, type RoomSummary } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import type { Actions, PageServerLoad } from './$types';

const HERE = '/games/liars-dice/';

export const load: PageServerLoad = ({ locals }) => {
  // streamed, so the page shows while the API wakes up
  const lists = api<DiceLists>('/api/dice', { token: locals.token }).then((result) => {
    if (!result.ok) error(result.status, apiMessage(result, 'Try again in a moment.'));
    return result.data;
  });
  return { lists };
};

export const actions: Actions = {
  create: async ({ locals }) => {
    if (!locals.token) redirect(303, `/login/?next=${encodeURIComponent(HERE)}`);

    const result = await api<{ room: RoomSummary }>('/api/dice/rooms', { method: 'POST', token: locals.token });
    if (!result.ok) {
      return fail(result.status, { message: apiMessage(result, 'Could not open a room.') });
    }
    redirect(303, `${HERE}${result.data.room.code}/`);
  },

  // shape only; the room page checks the rest
  join: async ({ request }) => {
    const form = await request.formData();
    const code = String(form.get('code') ?? '')
      .trim()
      .toUpperCase();
    if (!isRoomCode(code)) {
      return fail(400, { code, message: 'Room codes are six letters and numbers, like K7QX2M.' });
    }
    redirect(303, `${HERE}${code}/`);
  }
};
