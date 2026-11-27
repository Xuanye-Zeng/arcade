import { fail, redirect } from '@sveltejs/kit';
import { api, apiMessage } from '$lib/server/api.js';
import { safeNext, setSessionCookie } from '$lib/server/session.js';

const AVATAR_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
const AVATAR_MAX_BYTES = 5 * 1024 * 1024;

export function load({ locals, url }) {
  if (locals.user) redirect(303, safeNext(url.searchParams.get('next')));
}

export const actions = {
  default: async ({ request, cookies, url }) => {
    const form = await request.formData();
    const email = String(form.get('email') ?? '').trim();
    const username = String(form.get('username') ?? '').trim();
    const password = String(form.get('password') ?? '');
    const avatar = form.get('avatar');
    const hasAvatar = avatar instanceof File && avatar.size > 0;

    // The API checks all of this too. Checking the picture here first means a
    // bad file is caught before the account exists.
    const keep = { email, username };
    if (!email || !username || !password) {
      return fail(400, { ...keep, message: 'Fill in your email, a username and a password.' });
    }
    if (hasAvatar && !AVATAR_TYPES.includes(avatar.type)) {
      return fail(400, { ...keep, message: 'Profile pictures have to be PNG, JPEG, WebP or GIF.' });
    }
    if (hasAvatar && avatar.size > AVATAR_MAX_BYTES) {
      return fail(400, { ...keep, message: 'That picture is over 5 MB. Try a smaller one.' });
    }

    const signup = await api('/api/auth/signup', {
      method: 'POST',
      body: { email, username, password }
    });
    if (!signup.ok) {
      return fail(signup.status, { ...keep, message: apiMessage(signup, 'Could not create the account.') });
    }

    const login = await api('/api/auth/login', { method: 'POST', body: { email, password } });
    if (!login.ok) {
      return fail(login.status, {
        ...keep,
        message: 'Your account was created, but logging in failed. Try logging in.'
      });
    }
    setSessionCookie(cookies, login.data.token);

    if (hasAvatar) {
      const upload = new FormData();
      upload.set('avatar', avatar);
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
