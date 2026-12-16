<script lang="ts">
  import { page } from '$app/state';
  import LiveRoom from '$components/dice/LiveRoom.svelte';
  import { placeText } from '$lib/dice/words';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();

  const record = $derived('record' in data.lookup ? data.lookup.record : null);
  const shareUrl = $derived(`${page.url.origin}/games/liars-dice/${data.code}/`);
  const userId = $derived(data.user?.id ?? null);
</script>

<svelte:head>
  <title>Room {data.code} · Liar&rsquo;s Dice · Xuanye Zeng&rsquo;s Arcade</title>
</svelte:head>

<header class="page-head">
  <p class="kicker"><a href="/games/liars-dice/">Liar&rsquo;s Dice</a> &middot; Room {data.code}</p>
  <h1>{record ? 'Final result' : 'Room ' + data.code}</h1>
</header>

{#if record}
  <p class="meta">
    {record.status === 'abandoned' ? 'Abandoned' : 'Finished'}
    {new Date(record.finishedAt).toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}
    &middot; {record.rounds} rounds
  </p>
  <ol class="standings">
    {#each record.players as player (player.id)}
      <li class:standings__winner={player.id === record.winner}>
        <span class="standings__place">{record.status === 'abandoned' ? '–' : placeText(player.place)}</span>
        <span>{player.username}{player.id === userId ? ' (you)' : ''}</span>
        {#if player.id === record.winner}<span class="standings__tag">Winner</span>{/if}
      </li>
    {/each}
  </ol>
  <p><a class="button" href="/games/liars-dice/">All rooms</a></p>
{:else}
  {#key data.code}
    <LiveRoom code={data.code} {shareUrl} spectating={data.spectating} watchUrl={data.watchUrl} />
  {/key}
{/if}

<style>
  .page-head .kicker a {
    color: inherit;
  }

  .standings {
    display: grid;
    gap: 0;
    max-width: 32rem;
    margin: var(--space-6) 0 var(--space-8);
    padding: 0;
    list-style: none;
    font-family: var(--font-sans);
    border-top: var(--rule-strong);
  }

  .standings li {
    display: flex;
    gap: var(--space-4);
    align-items: center;
    padding: var(--space-3) 0;
    border-bottom: var(--rule-thin);
  }

  .standings__place {
    min-width: 2.5rem;
    font-weight: 800;
    font-variant-numeric: tabular-nums;
    color: var(--color-text-muted);
  }

  .standings__winner {
    font-weight: 700;
  }

  .standings__winner .standings__place {
    color: var(--color-success);
  }

  .standings__tag {
    margin-left: auto;
    font-size: var(--step--2);
    font-weight: 800;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-success);
  }
</style>
