<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { PageProps } from './$types';

  let { form }: PageProps = $props();
  let pending = $state(false);

  const next = $derived(page.url.searchParams.get('next'));
  const registerHref = $derived(next ? `/register/?next=${encodeURIComponent(next)}` : '/register/');

  const submit: SubmitFunction = () => {
    pending = true;
    return async ({ update }) => {
      await update({ reset: false });
      pending = false;
    };
  };
</script>

<svelte:head>
  <title>Log in · Xuanye Zeng&rsquo;s Arcade</title>
  <meta name="description" content="Log in to play Battleship on Xuanye Zeng's Arcade." />
</svelte:head>

<header class="page-head">
  <p class="kicker">Account</p>
  <h1>Log in</h1>
  <p class="deck">You need an account to start or join a game of Battleship.</p>
</header>

<form method="POST" class="form" use:enhance={submit}>
  {#if form?.message}
    <p class="notice notice--error" role="alert">{form.message}</p>
  {/if}

  <div class="field">
    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
  </div>

  <div class="field">
    <label for="password">Password</label>
    <input id="password" name="password" type="password" autocomplete="current-password" required />
  </div>

  <div>
    <button class="button" type="submit" disabled={pending}>
      {pending ? 'Logging in…' : 'Log in'}
    </button>
  </div>

  <p class="switch">No account yet? <a href={registerHref}>Register</a></p>
</form>

<style>
  .switch {
    margin: 0;
    font-family: var(--font-sans);
    font-size: var(--step--1);
  }
</style>
