import { dev } from '$app/environment';

const COOKIE = 'session';

export function getSessionToken(cookies) {
  return cookies.get(COOKIE) ?? null;
}

// httpOnly keeps the token away from page scripts. The API's session lasts
// 30 days, so the cookie does too.
export function setSessionCookie(cookies, token) {
  cookies.set(COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: !dev,
    maxAge: 60 * 60 * 24 * 30
  });
}

export function clearSessionCookie(cookies) {
  cookies.delete(COOKIE, { path: '/' });
}

// Only follow ?next= to a path on this site, never to another host.
export function safeNext(value, fallback = '/games/battleship/') {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : fallback;
}
