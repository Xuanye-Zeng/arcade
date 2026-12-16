import { error } from '@sveltejs/kit';
import { request } from '$lib/server/api';
import type { RequestHandler } from './$types';

// The <img> tags point here rather than at the API, so even pictures come
// through the SvelteKit server.
export const GET: RequestHandler = async ({ params }) => {
  if (!/^\d+$/.test(params.id)) error(404, 'No such user');

  const response = await request(`/api/users/${params.id}/avatar`);
  if (!response.ok) error(response.status === 404 ? 404 : 502, 'No picture for that user');

  return new Response(response.body, {
    headers: {
      'Content-Type': response.headers.get('Content-Type') ?? 'image/webp',
      'Cache-Control': 'public, max-age=3600'
    }
  });
};
