import type { Handle } from '@sveltejs/kit';
import type { Account } from '@xuanye-zeng/arcade-core';
import { api } from '$lib/server/api';
import { clearSessionCookie, getSessionToken } from '$lib/server/session';

export const handle: Handle = async ({ event, resolve }) => {
  const token = getSessionToken(event.cookies);
  event.locals.token = token;
  event.locals.user = null;

  // Avatar images don't need to know who is asking, so they skip the lookup.
  if (token && !event.url.pathname.startsWith('/avatars/')) {
    try {
      const me = await api<{ user: Account }>('/api/auth/me', { token });
      if (me.ok) {
        event.locals.user = me.data.user;
      } else if (me.status === 401) {
        // Expired or logged out somewhere else.
        clearSessionCookie(event.cookies);
        event.locals.token = null;
      }
    } catch {
      // API asleep or down. The page still renders, just logged out, so the
      // crossword and 2048 keep working.
    }
  }

  return resolve(event);
};
