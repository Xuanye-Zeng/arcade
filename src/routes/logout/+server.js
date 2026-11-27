import { redirect } from '@sveltejs/kit';
import { api } from '$lib/server/api.js';
import { clearSessionCookie } from '$lib/server/session.js';

export async function POST({ locals, cookies }) {
  if (locals.token) {
    // Ends the session on the API side. The cookie goes either way, even if
    // the API can't be reached right now.
    await api('/api/auth/logout', { method: 'POST', token: locals.token }).catch(() => {});
  }
  clearSessionCookie(cookies);
  redirect(303, '/');
}
