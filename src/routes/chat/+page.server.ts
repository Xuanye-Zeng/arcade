import { redirect } from '@sveltejs/kit';
import type { PageServerLoad } from './$types';

// Anyone logged in can read and post. The history arrives over the socket.
export const load: PageServerLoad = ({ locals }) => {
  if (!locals.user) redirect(303, '/login/?next=%2Fchat%2F');
};
