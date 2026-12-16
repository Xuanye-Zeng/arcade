<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidateAll } from '$app/navigation';
  import type { SubmitFunction } from '@sveltejs/kit';
  import { MAX_PLAYERS } from '@xuanye-zeng/arcade-core';
  import Icon from '$components/Icon.svelte';
  import Die from '$components/dice/Die.svelte';
  import RecordRow from '$components/dice/RecordRow.svelte';
  import { listNames } from '$lib/dice/words';
  import type { PageProps } from './$types';

  let { data, form }: PageProps = $props();

  const user = $derived(data.user);
  const back = encodeURIComponent('/games/liars-dice/');

  let creating = $state(false);

  const create: SubmitFunction = () => {
    creating = true;
    return async ({ update }) => {
      await update();
      creating = false;
    };
  };
</script>

<svelte:head>
  <title>Liar&rsquo;s Dice · Xuanye Zeng&rsquo;s Arcade</title>
  <meta
    name="description"
    content="Liar's Dice for three to six players, live in the browser: open a room, share the code, and bluff."
  />
</svelte:head>

<header class="page-head">
  <p class="kicker">Game No. 4</p>
  <h1>Liar&rsquo;s Dice</h1>
  <p class="deck">
    Three to six players, five hidden dice each. Bid on what&rsquo;s under everyone&rsquo;s cups, or
    call the last bid a lie.
  </p>
  <p class="page-links">
    <a href="/high-score/">High scores</a>
    <span aria-hidden="true">&middot;</span>
    <a href="/chat/">Chat room</a>
  </p>
</header>

<div class="layout">
  <div class="lists">
    {#if form?.message}
      <p class="notice notice--error" role="alert">{form.message}</p>
    {/if}

    <div class="entry">
      {#if user}
        <form method="POST" action="?/create" class="entry__box" use:enhance={create}>
          <h2 class="entry__title">Start a room</h2>
          <p class="meta">You get a code to share. The game starts once three people are in.</p>
          <button class="button" type="submit" disabled={creating}>
            {creating ? 'Opening…' : 'Open a new room'}
          </button>
        </form>
      {:else}
        <div class="entry__box">
          <h2 class="entry__title">Start a room</h2>
          <p class="meta">
            <a href="/login/?next={back}">Log in</a> or <a href="/register/?next={back}">register</a>
            to play. Finished games are open to everyone.
          </p>
        </div>
      {/if}

      <form method="POST" action="?/join" class="entry__box">
        <h2 class="entry__title"><label for="code">Join with a code</label></h2>
        <div class="join">
          <input
            id="code"
            name="code"
            class="join__input"
            autocomplete="off"
            autocapitalize="characters"
            spellcheck="false"
            maxlength="6"
            placeholder="K7QX2M"
            value={form?.code ?? ''}
            required
          />
          <button class="button" type="submit">Join</button>
        </div>
      </form>
    </div>

    {#await data.lists}
      <p class="meta" role="status">Loading rooms…</p>
    {:then lists}
      <section aria-labelledby="open-title">
        <h2 id="open-title" class="section-title">Open rooms</h2>
        {#if lists.open.length === 0}
          <p class="empty">No rooms are waiting for players right now.</p>
        {:else}
          <ul class="rows">
            {#each lists.open as room (room.code)}
              <li class="row">
                <div>
                  <p class="row__title">Room {room.code}</p>
                  <p class="meta">
                    {listNames(room.players.map((p) => p.username))} &middot; {room.players.length} of {MAX_PLAYERS}
                  </p>
                </div>
                <a class="button button--ghost" href="/games/liars-dice/{room.code}/">
                  Join <span class="visually-hidden">room {room.code}</span>
                  <Icon name="icon-arrow" />
                </a>
              </li>
            {/each}
          </ul>
        {/if}
      </section>

      {#if (lists.live ?? []).length > 0}
        <section aria-labelledby="live-title">
          <h2 id="live-title" class="section-title">Being played now</h2>
          <ul class="rows">
            {#each lists.live ?? [] as room (room.code)}
              <li class="row">
                <div>
                  <p class="row__title">Room {room.code}</p>
                  <p class="meta">{listNames(room.players.map((p) => p.username))}</p>
                </div>
                <a class="button button--ghost" href="/games/liars-dice/{room.code}/">
                  {user && room.players.some((p) => p.id === user.id) ? 'Rejoin' : 'Watch'}
                  <span class="visually-hidden">room {room.code}</span>
                  <Icon name="icon-arrow" />
                </a>
              </li>
            {/each}
          </ul>
        </section>
      {/if}

      {#if user}
        <section aria-labelledby="mine-title">
          <h2 id="mine-title" class="section-title">Your games</h2>
          {#if lists.mine.length === 0}
            <p class="empty">You haven&rsquo;t finished a game yet.</p>
          {:else}
            <ul class="rows">
              {#each lists.mine as record (record.code)}
                <RecordRow {record} userId={user.id} />
              {/each}
            </ul>
          {/if}
        </section>
      {/if}

      <section aria-labelledby="recent-title">
        <h2 id="recent-title" class="section-title">Recently finished</h2>
        {#if lists.recent.length === 0}
          <p class="empty">No games have finished yet.</p>
        {:else}
          <ul class="rows">
            {#each lists.recent as record (record.code)}
              <RecordRow {record} userId={user?.id ?? null} />
            {/each}
          </ul>
        {/if}
      </section>
    {:catch problem}
      <div class="notice notice--error" role="alert">
        <p>Couldn&rsquo;t load the rooms. {problem instanceof Error ? problem.message : ''}</p>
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
      <li>Everyone rolls five dice in secret. You see your own dice and how many the others have.</li>
      <li>
        On your turn, bid on the whole table: &ldquo;there are at least four 5s.&rdquo; Each bid has
        to raise the last one: more dice, or the same number of a higher face.
      </li>
      <li>
        <span class="wild"><Die face={1} size="1.5rem" decorative /> Ones are wild.</span> They count
        as every face, so you bid on 2 to 6 only.
      </li>
      <li>
        Or call liar instead. Everyone&rsquo;s dice are shown. If there were fewer than the bid said,
        the bidder loses a die; otherwise you do.
      </li>
      <li>Out of dice, out of the game. The last player holding dice wins.</li>
      <li>
        Drop out by accident and you have 30 seconds to come back with the same dice. After that your
        seat is gone and the round is rolled again.
      </li>
    </ul>
  </aside>
</div>

<style>
  .page-links {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin: var(--space-3) 0 0;
    font-family: var(--font-sans);
    font-weight: 700;
  }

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

  .entry {
    display: grid;
    gap: var(--space-4);
  }

  .entry__box {
    display: grid;
    gap: var(--space-3);
    justify-items: start;
    align-content: start;
    padding: var(--space-4);
    background-color: var(--color-surface);
    border: var(--rule-thin);
    border-top: 4px solid var(--color-rule-strong);
  }

  .entry__box .meta {
    margin: 0;
  }

  .entry__title {
    margin: 0;
    font-size: var(--step-1);
  }

  .join {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
  }

  .join__input {
    width: 9rem;
    min-height: var(--tap-size);
    padding: var(--space-2) var(--space-3);
    font-family: var(--font-sans);
    font-size: var(--step-1);
    font-weight: 700;
    letter-spacing: 0.12em;
    text-transform: uppercase;
    color: var(--color-text);
    background-color: var(--color-bg);
    border: var(--rule-strong);
    border-radius: var(--radius);
  }

  .join__input::placeholder {
    color: var(--color-text-muted);
  }

  .section-title {
    margin-bottom: 0;
  }

  .rows {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-4);
    align-items: center;
    justify-content: space-between;
    padding-block: var(--space-4);
    border-bottom: var(--rule-thin);
  }

  .row p {
    margin: 0;
  }

  .row__title {
    font-family: var(--font-sans);
    font-weight: 700;
  }

  .empty {
    margin: var(--space-4) 0 0;
    font-style: italic;
    color: var(--color-text-muted);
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

  .wild {
    display: inline-flex;
    gap: var(--space-2);
    align-items: center;
    font-weight: 700;
  }

  @media (min-width: 40em) {
    .entry {
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
  }

  @media (min-width: 60em) {
    .layout {
      grid-template-columns: minmax(0, 2fr) minmax(0, 1fr);
    }
  }
</style>
