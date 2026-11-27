import { fail, redirect } from '@sveltejs/kit';
import { api, apiMessage } from '$lib/server/api.js';
import { safeNext, setSessionCookie } from '$lib/server/session.js';

export function load({ locals, url }) {
  if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
}

export const actions = {
  default: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');

    if (!email || !password) {
      return fail(400, { email, message: 'Enter your email and password.' });
    }

    const result = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    if (!result.ok) {
      return fail(result.status, { email, message: apiMessage(result, 'Could not log in.') });
    }

    setSessionCookie(cookies, result.data.token);
    redirect(303, safeNext(url.searchParams.get('next')));
  }
};
