import { env } from '$env/dynamic/private';

// The API's WebSocket address, ws:// locally and wss:// once the API is on https.
export function socketUrl(): string {
  const url = new URL('/ws', env.API_URL);
  url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
  return url.href;
}
