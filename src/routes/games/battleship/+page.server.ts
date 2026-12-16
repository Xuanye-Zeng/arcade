import { error, fail, redirect } from '@sveltejs/kit';
import type { BattleshipGame, BattleshipLists } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
  // Not awaited, so the page can show its loading state while the list is on
  // its way. A failure rejects the promise and the page shows its error state.
  const games = api<BattleshipLists>('/api/games', { token: locals.token }).then((result) => {
    if (!result.ok) error(result.status, apiMessage(result, 'Try again in a moment.'));
    return result.data;
  });

  return { games };
};

export const actions: Actions = {
  create: async ({ locals }) => {
    if (!locals.token) redirect(303, '/login/?next=/games/battleship/');

    const result = await api<{ game: BattleshipGame }>('/api/games', { method: 'POST', token: locals.token });
    if (!result.ok) {
      return fail(result.status, { message: apiMessage(result, 'Could not start a game.') });
    }

    redirect(303, `/games/battleship/${result.data.game.id}/`);
  },

  join: async ({ request, locals }) => {
    if (!locals.token) redirect(303, '/login/?next=/games/battleship/');

    const form = await request.formData();
    const id = String(form.get('game') ?? '');
    if (!/^\d+$/.test(id)) {
      return fail(400, { message: "That game id doesn't look right." });
    }

    const result = await api(`/api/games/${id}/players`, { method: 'POST', token: locals.token });
    if (!result.ok) {
      return fail(result.status, { message: apiMessage(result, 'Could not join that game.') });
    }

    redirect(303, `/games/battleship/${id}/`);
  }
};
