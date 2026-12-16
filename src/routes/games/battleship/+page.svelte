<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import GameRow from '$components/battleship/GameRow.svelte';
  import Icon from '$components/Icon.svelte';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();

  const user = $derived(data.user);
  const back = encodeURIComponent('/games/battleship/');

  let creating = $state(false);
  let joining = $state<string | null>(null);

  const create: SubmitFunction = () => {
    creating = true;
    return async ({ update }) => {
      await update();
      creating = false;
    };
  };

  const join: SubmitFunction = ({ formData }) => {
    joining = String(formData.get('game') ?? '');
    return async ({ update }) => {
      await update();
      joining = null;
    };
  };
</script>

<svelte:head>
  <title>Battleship · Xuanye Zeng&rsquo;s Arcade</title>
  <meta
    name="description"
    content="Two-player Battleship: start a game, join someone else's, or look at finished games."
  />
</svelte:head>

<header class="page-head">
  <p class="kicker">Game No. 3</p>
  <h1>Battleship</h1>
  <p class="deck">
    Two players, two 10&times;10 boards. Take turns firing at each other&rsquo;s fleet. Sink all
    five ships first to win.
  </p>
</header>

<div class="layout">
  <div class="lists">
    {#if form?.message}
      <p class="notice notice--error" role="alert">{form.message}</p>
    {/if}

    {#if user}
      <form method="POST" action="?/create" class="start" use:enhance={create}>
        <button class="button" type="submit" disabled={creating}>
          {creating ? 'Starting a game…' : 'Start a new game'}
        </button>
        <p class="meta">
          Both fleets are placed at random. Your game is listed under Open games until someone
          joins.
        </p>
      </form>
    {:else}
      <div class="notice">
        <p>
          <a href="/login/?next={back}">Log in</a> or <a href="/register/?next={back}">register</a>
          to start a game or join one. Finished games are open to everyone.
        </p>
      </div>
    {/if}

    {#await data.games}
      <div class="loading" role="status">
        <p class="loading__text">Loading games…</p>
        {#each { length: 3 }, i (i)}
          <div class="skeleton" aria-hidden="true">
            <span class="skeleton__avatar"></span>
            <span class="skeleton__lines"><span></span><span></span></span>
          </div>
        {/each}
      </div>
    {:then games}
      {#if user}
        <section aria-labelledby="mine-title">
          <h2 id="mine-title" class="section-title">Your games</h2>
          {#if games.mine.length === 0}
            <p class="empty">You aren&rsquo;t in any games yet. Start one, or join one below.</p>
          {:else}
            <ul class="games">
              {#each games.mine as game (game.id)}
                <GameRow {game} userId={user.id}>
                  <a class="button button--ghost" href="/games/battleship/{game.id}/">
                    {game.status === 'playing' && game.turn === user.id ? 'Play' : 'Open'}
                    <Icon name="icon-arrow" />
                  </a>
                </GameRow>
              {/each}
            </ul>
          {/if}
        </section>
      {/if}

      <section aria-labelledby="open-title">
        <h2 id="open-title" class="section-title">Open games</h2>
        {#if games.waiting.length === 0}
          <p class="empty">
            Nobody is waiting for an opponent right now.
            {#if user}Start a game and it will show up here for other players.{/if}
          </p>
        {:else}
          <ul class="games">
            {#each games.waiting as game (game.id)}
              <GameRow {game} userId={user?.id}>
                {#if user}
                  <form method="POST" action="?/join" use:enhance={join}>
                    <input type="hidden" name="game" value={game.id} />
                    <button class="button" type="submit" disabled={joining !== null}>
                      {joining === String(game.id) ? 'Joining…' : 'Join'}
                    </button>
                  </form>
                {:else}
                  <a class="button button--ghost" href="/login/?next={back}">Log in to join</a>
                {/if}
              </GameRow>
            {/each}
          </ul>
        {/if}
      </section>

      <section aria-labelledby="finished-title">
        <h2 id="finished-title" class="section-title">Recently finished</h2>
        {#if games.finished.length === 0}
          <p class="empty">No games have finished yet.</p>
        {:else}
          <ul class="games">
            {#each games.finished as game (game.id)}
              <GameRow {game} userId={user?.id}>
                <a class="button button--ghost" href="/games/battleship/{game.id}/">
                  View
                  <Icon name="icon-arrow" />
                </a>
              </GameRow>
            {/each}
          </ul>
        {/if}
      </section>
    {:catch problem}
      <div class="notice notice--error" role="alert">
        <p>Couldn&rsquo;t load the games. {problem?.message ?? ''}</p>
        <p>
          <button class="button button--ghost" type="button" onclick={() => invalidateAll()}>
            Try again
          </button>
        </p>
      </div>
    {/await}
  </div>

  <aside class="rules" aria-labelledby="rules-title">
    <h2 id="rules-title" class="section-title">How to play</h2>
    <ul>
      <li>
        Each side has five ships: a carrier (5 squares), a battleship (4), a cruiser (3), a
        submarine (3) and a destroyer (2). The server places them when the game starts.
      </li>
      <li>You can see your own ships. The other board starts blank.</li>
      <li>
        On your turn, pick a square on the other board. You&rsquo;ll find out right away whether
        it was a hit or a miss.
      </li>
      <li>When every square of a ship is hit, it sinks, and both players can see which one.</li>
      <li>Sink the whole fleet to win. Finished games stay up for anyone to look at.</li>
      <li>
        Keyboard: Tab to the board, arrow keys to move, Enter or Space to fire.
      </li>
    </ul>
  </aside>
</div>

<style>
  .layout {
    display: grid;
    gap: var(--space-12);
    align-items: start;
  }

  .lists {
    display: grid;
    gap: var(--space-8);
    min-width: 0;
  }

  .lists > .notice {
    margin: 0;
  }

  .start {
    display: grid;
    gap: var(--space-2);
    justify-items: start;
  }

  .start .meta {
    margin: 0;
  }

  .section-title {
    margin-bottom: 0;
  }

  .games {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .empty {
    margin: var(--space-4) 0 0;
    font-style: italic;
    color: var(--color-text-muted);
  }

  .loading__text {
    margin: 0 0 var(--space-2);
    font-family: var(--font-sans);
    font-size: var(--step--1);
    color: var(--color-text-muted);
  }

  .skeleton {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    padding-block: var(--space-4);
    border-bottom: var(--rule-thin);
  }

  .skeleton__avatar,
  .skeleton__lines span {
    background-color: var(--color-surface-alt);
    animation: shimmer 1.2s ease-in-out infinite alternate;
  }

  .skeleton__avatar {
    flex: none;
    width: 50px;
    height: 50px;
  }

  .skeleton__lines {
    display: grid;
    flex: 1;
    gap: var(--space-2);
  }

  .skeleton__lines span {
    height: 0.875rem;
  }

  .skeleton__lines span:first-child {
    width: 60%;
  }

  .skeleton__lines span:last-child {
    width: 35%;
  }

  @keyframes shimmer {
    to {
      background-color: var(--color-rule);
    }
  }

  .rules ul {
    padding-left: 1.25em;
  }

  .rules li {
    margin-bottom: var(--space-2);
  }

  .rules li::marker {
    color: var(--color-accent);
  }

  @media (min-width: 60em) {
    .layout {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    }
  }
</style>
