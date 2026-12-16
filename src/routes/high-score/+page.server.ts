import { error } from '@sveltejs/kit';
import type { HighScores } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import type { PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals }) => {
  // streamed, so the page shows while the API wakes up
  const scores = api<HighScores>('/api/dice/high-scores', { token: locals.token }).then((result) => {
    if (!result.ok) error(result.status, apiMessage(result, 'Try again in a moment.'));
    return result.data;
  });
  return { scores };
};
