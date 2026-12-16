import type { Cookies } from '@sveltejs/kit';
import { dev } from '$app/environment';

const COOKIE = 'session';

export function getSessionToken(cookies: Cookies): string | null {
  return cookies.get(COOKIE) ?? null;
}

// httpOnly keeps the token away from page scripts. The API's session lasts
// 30 days, so the cookie does too.
export function setSessionCookie(cookies: Cookies, token: string): void {
  cookies.set(COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'lax',
    secure: !dev,
    maxAge: 60 * 60 * 24 * 30
  });
}

export function clearSessionCookie(cookies: Cookies): void {
  cookies.delete(COOKIE, { path: '/' });
}

// Only follow ?next= to a path on this site, never to another host.
export function safeNext(value: string | null, fallback = '/games/liars-dice/'): string {
  return value && value.startsWith('/') && !value.startsWith('//') ? value : fallback;
}
