<script lang="ts">
  import { FLEET, isGameComplete, isSunk, type SeaBoard } from '@xuanye-zeng/arcade-core';
  import { shipName } from '$lib/battleship';

  /**
   * The five ships and whether each is still afloat. On the opponent's board
   * the API only names ships once they're sunk, which is exactly what this
   * needs to know.
   */
  let { board, title }: { board: SeaBoard; title: string } = $props();

  const ships = $derived(FLEET.map((ship) => ({ ...ship, sunk: isSunk(board, ship.name) })));
  const afloat = $derived(ships.filter((ship) => !ship.sunk).length);
</script>

<div class="fleet">
  <p class="fleet__title">
    {title}:
    <span class="fleet__count">
      {isGameComplete(board) ? 'all five sunk' : `${afloat} of ${FLEET.length} afloat`}
    </span>
  </p>
  <ul class="fleet__list">
    {#each ships as ship (ship.name)}
      <li class:sunk={ship.sunk}>
        <span class="pips" aria-hidden="true">
          {#each { length: ship.length }, i (i)}
            <span class="pip"></span>
          {/each}
        </span>
        <span class="fleet__name">{shipName(ship.name)}</span>
        <span class="fleet__state">{ship.sunk ? 'Sunk' : 'Afloat'}</span>
      </li>
    {/each}
  </ul>
</div>

<style>
  .fleet {
    font-family: var(--font-sans);
    font-size: var(--step--1);
  }

  .fleet__title {
    margin: 0 0 var(--space-2);
    font-weight: 700;
  }

  .fleet__count {
    font-weight: 400;
    color: var(--color-text-muted);
  }

  .fleet__list {
    display: grid;
    gap: var(--space-1);
    max-width: 20rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    max-width: none;
  }

  .pips {
    display: inline-flex;
    gap: 2px;
    width: 3.25rem;
  }

  .pip {
    width: 0.5rem;
    height: 0.5rem;
    background-color: var(--color-accent-soft);
    border: 1.5px solid var(--color-accent);
  }

  .fleet__state {
    margin-left: auto;
    font-size: var(--step--2);
    font-weight: 700;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-text-muted);
  }

  /* Sunk ships: filled pips, struck-through name, "Sunk" in ink. */
  .sunk .pip {
    background-color: var(--color-text);
    border-color: var(--color-text);
  }

  .sunk .fleet__name {
    text-decoration: line-through;
    text-decoration-thickness: 2px;
  }

  .sunk .fleet__state {
    color: var(--color-text);
  }
</style>
