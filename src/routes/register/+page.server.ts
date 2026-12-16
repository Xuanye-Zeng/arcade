import { fail, redirect } from '@sveltejs/kit';
import type { Account } from '@xuanye-zeng/arcade-core';
import { api, apiMessage } from '$lib/server/api';
import { safeNext, setSessionCookie } from '$lib/server/session';
import type { Actions, PageServerLoad } from './$types';

const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export const load: PageServerLoad = ({ locals, url }) => {
  if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
};

export const actions: Actions = {
  default: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '').trim();
    const username = String(form.get('username') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const avatar = form.get('avatar');
    const picture = avatar instanceof File && avatar.size > 0 ? avatar : null;

    // The API checks all of this too. Checking the picture here first means a
    // bad file is caught before the account exists.
    const keep = { email, username };
    if (!email || !username || !password) {
      return fail(400, { ...keep, message: 'Fill in your email, a username and a password.' });
    }
    if (picture && !AVATAR_TYPES.includes(picture.type)) {
      return fail(400, { ...keep, message: 'Profile pictures have to be PNG, JPEG, WebP or GIF.' });
    }
    if (picture && picture.size > AVATAR_MAX_BYTES) {
      return fail(400, { ...keep, message: 'That picture is over 5 MB. Try a smaller one.' });
    }

    const signup = await api<{ user: Account }>('/api/auth/signup', {
      method: 'POST',
      body: { email, username, password }
    });
    if (!signup.ok) {
      return fail(signup.status, { ...keep, message: apiMessage(signup, 'Could not create the account.') });
    }

    const login = await api<{ token: string; user: Account }>('/api/auth/login', {
      method: 'POST',
      body: { email, password }
    });
    if (!login.ok) {
      return fail(login.status, {
        ...keep,
        message: 'Your account was created, but logging in failed. Try logging in.'
      });
    }
    setSessionCookie(cookies, login.data.token);

    if (picture) {
      const upload = new FormData();
      upload.set('avatar', picture);
      const result = await api(`/api/users/${signup.data.user.id}/avatar`, {
        method: 'PUT',
        token: login.data.token,
        body: upload
      });
      // The account is fine without a picture, so this doesn't stop signup.
      if (!result.ok) console.error('Avatar upload failed:', result.status, result.data);
    }

    redirect(303, safeNext(url.searchParams.get('next')));
  }
};
