<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { BattleshipSummary } from '@xuanye-zeng/arcade-core';
  import Avatar from '$components/Avatar.svelte';
  import { playerName } from '$lib/battleship';

  /** One game in a list: who's in it, where it stands, and an action. */
  interface Props {
    game: BattleshipSummary;
    userId?: number | null;
    children?: Snippet;
  }

  let { game, userId = null, children }: Props = $props();

  const inGame = $derived(game.players.some((player) => player.id === userId));

  const title = $derived(
    game.players.map((player) => (player.id === userId ? 'You' : player.username)).join(' vs ')
  );

  const status = $derived.by(() => {
    if (game.status === 'waiting') {
      return inGame ? 'Waiting for someone to join' : 'Looking for an opponent';
    }
    if (game.status === 'playing') {
      return game.turn === userId ? 'Your turn' : `${playerName(game, game.turn)}'s turn`;
    }
    if (inGame) return game.winner === userId ? 'You won' : 'You lost';
    return `${playerName(game, game.winner)} won`;
  });

  const urgent = $derived(game.status === 'playing' && game.turn === userId);
</script>

<li class="row">
  <span class="avatars">
    {#each game.players as player (player.id)}
      <Avatar user={player} />
    {/each}
  </span>

  <span class="text">
    <span class="title">{title}</span>
    <span class="status" class:status--urgent={urgent}>{status}</span>
    <span class="number">Game #{game.id}</span>
  </span>

  {#if children}
    <span class="action">{@render children()}</span>
  {/if}
</li>

<style>
  .row {
    display: grid;
    grid-template-columns: auto minmax(0, 1fr);
    grid-template-areas:
      "avatars text"
      "avatars action";
    gap: var(--space-2) var(--space-4);
    align-items: center;
    max-width: none;
    padding-block: var(--space-4);
    border-bottom: var(--rule-thin);
  }

  .avatars {
    grid-area: avatars;
    display: flex;
    align-self: start;
  }

  /* The second avatar tucks under the first. */
  .avatars :global(.avatar + .avatar) {
    margin-left: -0.75rem;
    box-shadow: 0 0 0 2px var(--color-bg);
  }

  .text {
    grid-area: text;
    display: grid;
    gap: 2px;
    min-width: 0;
    font-family: var(--font-sans);
  }

  .title {
    overflow: hidden;
    font-family: var(--font-serif);
    font-size: var(--step-1);
    font-weight: 700;
    line-height: var(--leading-tight);
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .status {
    font-size: var(--step--1);
    font-weight: 600;
  }

  .status--urgent {
    color: var(--color-accent);
  }

  .number {
    font-size: var(--step--2);
    color: var(--color-text-muted);
  }

  .action {
    grid-area: action;
  }

  @media (min-width: 36em) {
    .row {
      grid-template-columns: auto minmax(0, 1fr) auto;
      grid-template-areas: "avatars text action";
    }

    .avatars {
      align-self: center;
    }
  }
</style>
