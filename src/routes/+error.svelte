<script>
  import { page } from '$app/state';

  const titles = {
    401: 'You need to log in',
    403: 'Not your game',
    404: 'Not found',
    503: 'The game server is asleep'
  };

  const title = $derived(titles[page.status] ?? 'Something went wrong');
  const loginHref = $derived(`/login/?next=${encodeURIComponent(page.url.pathname)}`);
</script>

<svelte:head>
  <title>{title} · Xuanye Zeng&rsquo;s Arcade</title>
</svelte:head>

<header class="page-head">
  <p class="kicker">Error {page.status}</p>
  <h1>{title}</h1>
  <p class="deck">{page.error?.message ?? 'Please try again.'}</p>
</header>

<div class="actions">
  {#if page.status === 401}
    <a class="button" href={loginHref}>Log in</a>
  {:else if page.status >= 500}
    <a class="button" href={page.url.pathname} data-sveltekit-reload>Try again</a>
  {/if}
  <a class="button button--ghost" href="/games/battleship/">All Battleship games</a>
</div>

<style>
  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }
</style>
