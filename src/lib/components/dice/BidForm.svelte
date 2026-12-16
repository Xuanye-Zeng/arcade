<script lang="ts">
  import { untrack } from 'svelte';
  import { isHigherBid, type Bid, type Face } from '@xuanye-zeng/arcade-core';
  import { bidText, faceWord } from '$lib/dice/words';
  import Die from './Die.svelte';

  // Same isHigherBid as the server, so illegal bids are disabled here too.
  interface Props {
    previous: Bid | null;
    totalDice: number;
    onbid: (bid: Bid) => void;
    onchallenge: () => void;
  }

  let { previous, totalDice, onbid, onchallenge }: Props = $props();

  const FACES: Face[] = [2, 3, 4, 5, 6];

  function lowestRaise(last: Bid | null): Bid {
    if (!last) return { quantity: 1, face: 2 };
    if (last.face < 6) return { quantity: last.quantity, face: (last.face + 1) as Face };
    return { quantity: last.quantity + 1, face: 2 };
  }

  let quantity = $state(1);
  let face = $state<Face>(2);

  // Compare as text: every room update is a new object, and we only want to
  // reset when the bid itself changed.
  const previousKey = $derived(previous ? `${previous.quantity}x${previous.face}` : 'none');

  $effect.pre(() => {
    void previousKey;
    untrack(() => {
      const start = lowestRaise(previous);
      quantity = Math.min(start.quantity, totalDice);
      face = start.face;
    });
  });

  const bid = $derived<Bid>({ quantity, face });
  const tooMany = $derived(quantity > totalDice);
  const legal = $derived(!tooMany && isHigherBid(bid, previous));

  const hint = $derived(
    tooMany
      ? `There are only ${totalDice} dice on the table.`
      : legal
        ? `You’ll bid ${bidText(bid)}.`
        : `That doesn’t raise ${previous ? bidText(previous) : 'the bid'}. Bid more dice, or the same number of a higher face.`
  );

  function step(by: number) {
    quantity = Math.max(1, Math.min(totalDice, quantity + by));
  }

  function submit(event: SubmitEvent) {
    event.preventDefault();
    if (legal) onbid(bid);
  }
</script>

<form class="bid" onsubmit={submit}>
  <fieldset class="bid__group">
    <legend>How many dice</legend>
    <div class="stepper">
      <button type="button" class="stepper__button" onclick={() => step(-1)} aria-label="One fewer" disabled={quantity <= 1}>
        &minus;
      </button>
      <input
        class="stepper__input"
        type="number"
        inputmode="numeric"
        min="1"
        max={totalDice}
        bind:value={quantity}
        aria-label="Number of dice"
      />
      <button type="button" class="stepper__button" onclick={() => step(1)} aria-label="One more" disabled={quantity >= totalDice}>
        +
      </button>
    </div>
  </fieldset>

  <fieldset class="bid__group">
    <legend>Of which face</legend>
    <div class="faces">
      {#each FACES as option (option)}
        <label class="face">
          <input class="face__input" type="radio" name="face" value={option} bind:group={face} />
          <Die face={option} size="2.25rem" decorative />
          <span class="face__name">{faceWord(option)}</span>
        </label>
      {/each}
    </div>
  </fieldset>

  <p class="bid__hint" class:bid__hint--bad={!legal} aria-live="polite">{hint}</p>

  <div class="bid__actions">
    <button class="button" type="submit" disabled={!legal}>Bid {bidText(bid)}</button>
    {#if previous}
      <button class="button button--ghost" type="button" onclick={onchallenge}>
        Call liar on {bidText(previous)}
      </button>
    {/if}
  </div>
</form>

<style>
  .bid {
    display: grid;
    gap: var(--space-4);
  }

  .bid__group {
    margin: 0;
    padding: 0;
    border: 0;
  }

  .bid__group legend {
    margin-bottom: var(--space-2);
    padding: 0;
    font-family: var(--font-sans);
    font-size: var(--step--1);
    font-weight: 700;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
  }

  .stepper {
    display: inline-flex;
    align-items: stretch;
  }

  .stepper__button,
  .stepper__input {
    min-width: var(--tap-size);
    min-height: var(--tap-size);
    font-family: var(--font-sans);
    font-size: var(--step-1);
    font-weight: 700;
    color: var(--color-text);
    background-color: var(--color-surface);
    border: var(--rule-strong);
  }

  .stepper__button {
    cursor: pointer;
  }

  .stepper__button:disabled {
    cursor: not-allowed;
    color: var(--color-text-muted);
  }

  .stepper__input {
    width: 4.5rem;
    text-align: center;
    border-inline: 0;
    font-variant-numeric: tabular-nums;
  }

  /* one row even at 320px */
  .faces {
    display: grid;
    grid-template-columns: repeat(5, minmax(0, 1fr));
    gap: var(--space-1);
    max-width: 22rem;
  }

  .face {
    position: relative;
    display: grid;
    justify-items: center;
    gap: var(--space-1);
    min-width: 0;
    padding: var(--space-2) 0;
    font-family: var(--font-sans);
    font-size: var(--step--1);
    font-weight: 700;
    border: 2px solid var(--color-rule);
    border-radius: var(--radius);
    cursor: pointer;
  }

  .face:has(:checked) {
    background-color: var(--color-accent-soft);
    border-color: var(--color-accent);
    box-shadow: inset 0 -4px 0 var(--color-accent);
  }

  .face:has(:focus-visible) {
    outline: var(--focus-ring);
    outline-offset: 2px;
  }

  .face__input {
    position: absolute;
    opacity: 0;
    pointer-events: none;
  }

  .bid__hint {
    margin: 0;
    font-family: var(--font-sans);
    font-size: var(--step--1);
    color: var(--color-text-muted);
  }

  .bid__hint--bad {
    color: var(--color-error);
  }

  .bid__actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
  }

  .button[disabled] {
    cursor: not-allowed;
    opacity: 0.55;
  }
</style>
