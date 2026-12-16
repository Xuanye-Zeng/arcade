<script lang="ts">
  import type { DiceGameView, Member } from '@xuanye-zeng/arcade-core';

  interface Props {
    members: Member[];
    game: DiceGameView | null;
    you: number;
    serverNow: number;
  }

  let { members, game, you, serverNow }: Props = $props();

  function diceOf(id: number): number | null {
    return game?.players.find((player) => player.id === id)?.diceCount ?? null;
  }

  function secondsLeft(member: Member): number {
    return member.forfeitAt === null ? 0 : Math.max(0, Math.round((member.forfeitAt - serverNow) / 1000));
  }

  function clock(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }
</script>

<ul class="members">
  {#each members as member (member.id)}
    {@const dice = diceOf(member.id)}
    {@const turn = game?.turn === member.id}
    {@const out = game !== null && dice === 0}
    <li class="member" class:member--turn={turn} class:member--out={out}>
      <span class="member__line">
        <span class="dot" class:dot--on={member.connected} aria-hidden="true"></span>
        <span class="member__name">{member.name}</span>
        {#if member.id === you}<span class="member__you">(you)</span>{/if}
        {#if turn}
          <span class="member__turn">Bidding</span>
        {/if}
      </span>

      <span class="member__detail">
        {#if member.connected}
          Connected
        {:else if member.forfeitAt !== null}
          Disconnected &middot; {game ? 'loses their seat' : 'leaves the room'} in
          <span class="member__clock">{clock(secondsLeft(member))}</span>
        {:else}
          Disconnected
        {/if}
        {#if game && dice !== null}
          &middot; {out ? 'Out' : `${dice} ${dice === 1 ? 'die' : 'dice'}`}
        {/if}
      </span>

      {#if game && dice !== null && dice > 0}
        <span class="cups" aria-hidden="true">
          {#each { length: dice }, i (i)}
            <span class="cup"></span>
          {/each}
        </span>
      {/if}
    </li>
  {/each}
</ul>

<style>
  .members {
    display: grid;
    gap: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    border-top: var(--rule-thin);
  }

  .member {
    display: grid;
    gap: var(--space-1);
    padding: var(--space-3) var(--space-2) var(--space-3) var(--space-3);
    font-family: var(--font-sans);
    border-bottom: var(--rule-thin);
    border-left: 4px solid transparent;
  }

  .member--turn {
    background-color: var(--color-surface);
    border-left-color: var(--color-accent);
  }

  .member__line {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: center;
    min-width: 0;
  }

  .member__name {
    min-width: 0;
    overflow-wrap: anywhere;
    font-weight: 700;
  }

  .member--out .member__name {
    text-decoration: line-through;
    color: var(--color-text-muted);
  }

  .member__you {
    font-weight: 400;
    margin-left: calc(var(--space-1) * -1);
    color: var(--color-text-muted);
  }

  .member__turn {
    padding: 0 var(--space-2);
    font-size: var(--step--2);
    font-weight: 800;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-on-accent);
    background-color: var(--color-accent);
    border-radius: var(--radius);
  }

  .member__detail {
    font-size: var(--step--1);
    color: var(--color-text-muted);
  }

  .member__clock {
    font-variant-numeric: tabular-nums;
    font-weight: 700;
    color: var(--color-error);
  }

  .dot {
    flex: none;
    width: 0.75rem;
    height: 0.75rem;
    border: 2px solid var(--color-text-muted);
    border-radius: 50%;
  }

  .dot--on {
    background-color: var(--color-success);
    border-color: var(--color-success);
  }

  .cups {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }

  .cup {
    width: 0.875rem;
    height: 0.875rem;
    background-color: var(--color-surface-alt);
    border: 2px solid var(--color-text-muted);
    border-radius: 3px;
  }
</style>
