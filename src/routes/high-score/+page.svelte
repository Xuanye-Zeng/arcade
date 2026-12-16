<script lang="ts">
  import { invalidateAll } from '$app/navigation';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const userId = $derived(data.user?.id ?? null);

  // Players with the same number of wins and games share a place.
  function places(players: { wins: number; played: number }[]): number[] {
    return players.map((p, i) => {
      let first = i;
      while (first > 0 && players[first - 1].wins === p.wins && players[first - 1].played === p.played) first -= 1;
      return first + 1;
    });
  }
</script>

<svelte:head>
  <title>High scores · Liar&rsquo;s Dice · Xuanye Zeng&rsquo;s Arcade</title>
  <meta name="description" content="The players who have won the most games of Liar's Dice in the arcade." />
</svelte:head>

<header class="page-head">
  <p class="kicker"><a href="/games/liars-dice/">Liar&rsquo;s Dice</a></p>
  <h1>High scores</h1>
  <p class="deck">Who has won the most games. Abandoned games don&rsquo;t count.</p>
</header>

{#await data.scores}
  <p class="meta" role="status">Loading scores…</p>
{:then scores}
  {#if scores.players.length === 0}
    <p class="empty">Nobody has won a game yet. <a href="/games/liars-dice/">Start one</a>.</p>
  {:else}
    {@const place = places(scores.players)}
    <div class="table-wrap">
      <table class="scores">
        <caption class="visually-hidden">Players by number of Liar&rsquo;s Dice games won</caption>
        <thead>
          <tr>
            <th scope="col">Place</th>
            <th scope="col">Player</th>
            <th scope="col" class="num">Wins</th>
            <th scope="col" class="num">Played</th>
          </tr>
        </thead>
        <tbody>
          {#each scores.players as player, i (player.id)}
            <tr class:scores__you={player.id === userId}>
              <td class="place">{place[i]}</td>
              <th scope="row">
                {player.username}{#if player.id === userId}<span class="you"> (you)</span>{/if}
              </th>
              <td class="num">{player.wins}</td>
              <td class="num">{player.played}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  {/if}
{:catch problem}
  <div class="notice notice--error" role="alert">
    <p>Couldn&rsquo;t load the scores. {problem instanceof Error ? problem.message : ''}</p>
    <p>
      <button class="button button--ghost" type="button" onclick={() => invalidateAll()}>Try again</button>
    </p>
  </div>
{/await}

<style>
  .page-head .kicker a {
    color: inherit;
  }

  .table-wrap {
    max-width: 40rem;
    overflow-x: auto;
  }

  .scores {
    width: 100%;
    border-collapse: collapse;
    font-family: var(--font-sans);
    font-variant-numeric: tabular-nums;
  }

  .scores th,
  .scores td {
    padding: var(--space-3) var(--space-2);
    text-align: left;
    border-bottom: var(--rule-thin);
  }

  .scores thead th {
    font-size: var(--step--1);
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
  }

  .scores tbody th {
    font-weight: 700;
    overflow-wrap: anywhere;
  }

  .place {
    width: 3.5rem;
    font-weight: 800;
    color: var(--color-text-muted);
  }

  .scores .num {
    text-align: right;
    width: 4.5rem;
  }

  .scores__you {
    background-color: var(--color-accent-soft);
  }

  .you {
    font-weight: 400;
    color: var(--color-text-muted);
  }

  .empty {
    font-family: var(--font-sans);
  }
</style>
