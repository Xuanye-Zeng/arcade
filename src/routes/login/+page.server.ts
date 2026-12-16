import { fail, redirect } from '@sveltejs/kit';
import type { Account } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import { safeNext, setSessionCookie } from '$lib/server/session';
import type { Actions, PageServerLoad } from './$types';

export const load: PageServerLoad = ({ locals, url }) => {
  if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
};

export const actions: Actions = {
  default: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '').trim();
    const password = String(form.get('password') ?? '');

    if (!email || !password) {
      return fail(400, { email, message: 'Enter your email and password.' });
    }

    const result = await api<{ token: string; user: Account }>('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    });
    if (!result.ok) {
      return fail(result.status, { email, message: apiMessage(result, 'Could not log in.') });
    }

    setSessionCookie(cookies, result.data.token);
    redirect(303, safeNext(url.searchParams.get('next')));
  }
};
