import adapter from '@sveltejs/adapter-node';

// adapter-node builds a Node server into build/, which Render runs with
// `node build`. The site needs a server now: logins, games and every call to
// the API go through it.

/** @type {import('@sveltejs/kit').Config} */
export default {
  kit: {
    adapter: adapter(),
    alias: {
      $components: 'src/lib/components',
      $data: 'src/lib/data',
      $state: 'src/lib/state'
    }
  }
};
