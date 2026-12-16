<script lang="ts">
  import type { Member, Reveal } from '@xuanye-zeng/arcade-core';
  import { bidText, faceWord, nameOf } from '$lib/dice/words';
  import Die from './Die.svelte';

  interface Props {
    reveal: Reveal;
    members: Member[];
    you: number;
    title?: string;
  }

  let { reveal, members, you, title = 'Everyone’s dice' }: Props = $props();
</script>

<section class="reveal" aria-labelledby="reveal-title">
  <h2 id="reveal-title" class="reveal__title">{title}</h2>
  <p class="reveal__summary">
    The bid was {bidText(reveal.bid)}. The table had
    <strong>{reveal.count} {faceWord(reveal.bid.face, reveal.count)}</strong>, counting ones as wild.
  </p>
  <ul class="hands">
    {#each reveal.dice as hand (hand.playerId)}
      <li class="hand">
        <span class="hand__name">
          {nameOf(members, hand.playerId, you)}
          {#if hand.playerId === reveal.loser}<span class="hand__lost">lost a die</span>{/if}
        </span>
        <span class="hand__dice">
          {#each hand.dice as face, i (i)}
            <Die {face} size="2.25rem" counts={face === reveal.bid.face || face === 1} />
          {/each}
        </span>
      </li>
    {/each}
  </ul>
</section>

<style>
  .reveal {
    display: grid;
    gap: var(--space-3);
  }

  .reveal__title {
    margin: 0;
    font-size: var(--step-2);
  }

  .reveal__summary {
    margin: 0;
  }

  .hands {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .hand {
    display: grid;
    gap: var(--space-2);
  }

  .hand__name {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: baseline;
    font-family: var(--font-sans);
    font-size: var(--step--1);
    font-weight: 700;
  }

  .hand__lost {
    font-weight: 800;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-error);
  }

  .hand__dice {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-1);
  }
</style>
