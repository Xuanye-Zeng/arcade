import { error, fail, redirect } from '@sveltejs/kit';
import type { BattleshipGame, ShotReport } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = async ({ params, locals, depends }) => {
  // The page calls invalidate('app:game') to poll for the other player's move.
  depends('app:game');

  if (!/^\d+$/.test(params.id)) error(404, 'There is no game with that id.');

  const result = await api<{ game: BattleshipGame }>(`/api/games/${params.id}`, { token: locals.token });
  if (!result.ok) error(result.status, apiMessage(result, 'Could not load this game.'));

  return { game: result.data.game };
};

export const actions: Actions = {
  fire: async ({ request, params, locals }) => {
    if (!locals.token) return fail(401, { message: 'Log in to play.' });

    const form = await request.formData();
    const [x, y] = String(form.get('target') ?? '')
      .split(',')
      .map(Number);

    // Only the shape is checked here. Whether the shot is allowed (your turn,
    // a fresh square, the game still going) is up to the API.
    if (!Number.isInteger(x) || !Number.isInteger(y)) {
      return fail(400, { message: 'Pick a square to fire at.' });
    }

    const result = await api<{ shot: ShotReport; game: BattleshipGame }>(`/api/games/${params.id}/shots`, {
      method: 'POST',
      token: locals.token,
      body: { x, y }
    });
    if (!result.ok) {
      return fail(result.status, { message: apiMessage(result, 'That shot didn’t go through.') });
    }

    return { shot: result.data.shot };
  },

  join: async ({ params, locals }) => {
    if (!locals.token) redirect(303, `/login/?next=/games/battleship/${params.id}/`);

    const result = await api(`/api/games/${params.id}/players`, {
      method: 'POST',
      token: locals.token
    });
    if (!result.ok) {
      return fail(result.status, { message: apiMessage(result, 'Could not join this game.') });
    }

    return { joined: true };
  }
};
