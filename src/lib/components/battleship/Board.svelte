<script lang="ts">
  import {
    BATTLESHIP_SIZE,
    FLEET,
    isSunk,
    isValidShot,
    type LastShot,
    type SeaBoard,
    type Square
  } from '@xuanye-zeng/arcade-core';
  import { COLUMN_LABELS, ROW_LABELS, shipName, squareName } from '$lib/battleship';
  import Marker from './Marker.svelte';

  /**
   * One 10x10 board.
   *
   * With `interactive` set, every square is a submit button named "target"
   * with the value "x,y", so the board has to sit inside a <form>. It works
   * without JavaScript; with it, arrow keys move between squares and only one
   * square is in the tab order at a time.
   *
   * `canFire` says whether a shot is allowed right now (your turn, nothing in
   * flight). Squares stay focusable when it's false, so keyboard users don't
   * lose their place while they wait.
   */
  interface Props {
    board: SeaBoard;
    label: string;
    interactive?: boolean;
    canFire?: boolean;
    lastShot?: LastShot | null;
    pending?: { x: number; y: number } | null;
    variant?: 'own' | 'target';
  }

  let {
    board,
    label,
    interactive = false,
    canFire = false,
    lastShot = null,
    pending = null,
    variant = 'own'
  }: Props = $props();

  const SIZE = BATTLESHIP_SIZE;

  const sunk = $derived(new Set(FLEET.map((ship) => ship.name).filter((name) => isSunk(board, name))));

  const firstOpen = $derived(board.flat().findIndex((square) => square.shot === null));
  let chosen = $state<number | null>(null);
  const focusIndex = $derived(chosen ?? Math.max(firstOpen, 0));

  let grid: HTMLElement;

  function markFor(square: Square) {
    if (square.ship && sunk.has(square.ship)) return 'sunk';
    return square.shot;
  }

  function describe(square: Square, x: number, y: number) {
    const name = squareName(x, y);
    const ship = square.ship ? shipName(square.ship) : null;
    if (ship && square.ship && sunk.has(square.ship)) return `${name}, ${ship}, sunk`;
    if (square.shot === 'hit') return ship ? `${name}, ${ship}, hit` : `${name}, hit`;
    if (square.shot === 'miss') return `${name}, miss`;
    if (ship) return `${name}, ${ship}`;
    return interactive ? `${name}, not fired at` : `${name}, water`;
  }

  // Which sides of this square continue the same ship, so the hull can be
  // drawn as one piece instead of a row of boxes.
  function joins(x: number, y: number) {
    const name = board[y][x].ship;
    return {
      left: x > 0 && board[y][x - 1].ship === name,
      right: x < SIZE - 1 && board[y][x + 1].ship === name,
      up: y > 0 && board[y - 1][x].ship === name,
      down: y < SIZE - 1 && board[y + 1][x].ship === name
    };
  }

  function moveFocus(event: KeyboardEvent) {
    const x = focusIndex % SIZE;
    const y = Math.floor(focusIndex / SIZE);
    let next = focusIndex;

    if (event.key === 'ArrowLeft' && x > 0) next -= 1;
    else if (event.key === 'ArrowRight' && x < SIZE - 1) next += 1;
    else if (event.key === 'ArrowUp' && y > 0) next -= SIZE;
    else if (event.key === 'ArrowDown' && y < SIZE - 1) next += SIZE;
    else if (event.key === 'Home') next = y * SIZE;
    else if (event.key === 'End') next = y * SIZE + SIZE - 1;
    else if (!event.key.startsWith('Arrow')) return;

    event.preventDefault();
    chosen = next;
    grid.querySelectorAll('button')[next]?.focus();
  }

  function guard(event: MouseEvent, x: number, y: number) {
    if (!canFire || !isValidShot(board, x, y)) event.preventDefault();
  }
</script>

<div class="board board--{variant}" class:board--live={interactive && canFire}>
  <div class="labels labels--columns" aria-hidden="true">
    <span></span>
    {#each COLUMN_LABELS as column (column)}
      <span>{column}</span>
    {/each}
  </div>

  <div class="body">
    <div class="labels labels--rows" aria-hidden="true">
      {#each ROW_LABELS as row (row)}
        <span>{row}</span>
      {/each}
    </div>

    <div
      class="grid"
      bind:this={grid}
      role={interactive ? 'grid' : 'table'}
      aria-label={label}
      onkeydown={interactive ? moveFocus : undefined}
    >
      {#each board as row, y (y)}
        <div class="row" role="row">
          {#each row as square, x (x)}
            {@const mark = markFor(square)}
            {@const index = y * SIZE + x}
            {@const open = square.shot === null}
            <div
              class="square"
              class:square--last={lastShot && lastShot.x === x && lastShot.y === y}
              class:square--pending={pending && pending.x === x && pending.y === y}
              role={interactive ? 'gridcell' : 'cell'}
            >
              {#if square.ship}
                {@const side = joins(x, y)}
                <span
                  class="hull"
                  class:hull--sunk={sunk.has(square.ship)}
                  class:join-left={side.left}
                  class:join-right={side.right}
                  class:join-up={side.up}
                  class:join-down={side.down}
                ></span>
              {/if}

              {#if interactive}
                <button
                  type="submit"
                  name="target"
                  value="{x},{y}"
                  tabindex={index === focusIndex ? 0 : -1}
                  aria-label={describe(square, x, y)}
                  aria-disabled={!canFire || !open}
                  onclick={(event) => guard(event, x, y)}
                  onfocus={() => (chosen = index)}
                >
                  <Marker kind={mark ?? 'target'} />
                </button>
              {:else}
                <Marker kind={mark} />
                <span class="visually-hidden">{describe(square, x, y)}</span>
              {/if}
            </div>
          {/each}
        </div>
      {/each}
    </div>
  </div>
</div>

<style>
  .board {
    --label: 1.25rem;
    --water: var(--color-surface);
    --line: var(--color-rule);
    --frame: var(--color-rule-strong);

    width: 100%;
    max-width: 27rem;
    font-family: var(--font-sans);
  }

  /* The board you shoot at is a shade darker than your own, and its frame
     turns blue when it's your move. */
  .board--target {
    --water: var(--color-surface-alt);
  }

  .board--live {
    --frame: var(--color-accent);
  }

  .labels {
    display: grid;
    font-size: var(--step--2);
    font-weight: 700;
    line-height: 1;
    color: var(--color-text-muted);
  }

  .labels--columns {
    grid-template-columns: var(--label) repeat(10, 1fr);
    padding: 0 3px var(--space-1) 3px;
    text-align: center;
  }

  .labels--rows {
    grid-template-rows: repeat(10, 1fr);
    align-items: center;
    padding-block: 3px;
  }

  .body {
    display: grid;
    grid-template-columns: var(--label) minmax(0, 1fr);
  }

  .grid {
    display: grid;
    gap: 1px;
    background-color: var(--line);
    border: 3px solid var(--frame);
    transition: border-color var(--transition);
  }

  .row {
    display: grid;
    grid-template-columns: repeat(10, minmax(0, 1fr));
    gap: 1px;
  }

  .square {
    position: relative;
    display: grid;
    place-items: center;
    aspect-ratio: 1;
    background-color: var(--water);
  }

  /* Ships: a rounded hull, joined across the grid lines to its neighbours. */
  .hull {
    position: absolute;
    inset: 14%;
    background-color: var(--color-accent-soft);
    border: 2px solid var(--color-accent);
    border-radius: 40%;
    transition: background-color 400ms ease-out, border-color 400ms ease-out;
  }

  .hull.join-left {
    left: -1px;
    border-left: 0;
    border-top-left-radius: 0;
    border-bottom-left-radius: 0;
  }

  .hull.join-right {
    right: -1px;
    border-right: 0;
    border-top-right-radius: 0;
    border-bottom-right-radius: 0;
  }

  .hull.join-up {
    top: -1px;
    border-top: 0;
    border-top-left-radius: 0;
    border-top-right-radius: 0;
  }

  .hull.join-down {
    bottom: -1px;
    border-bottom: 0;
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
  }

  .hull--sunk {
    background-color: var(--color-text);
    border-color: var(--color-text);
  }

  .square--last::after {
    content: "";
    position: absolute;
    inset: 1px;
    z-index: 2;
    border: 2px solid var(--color-text);
    pointer-events: none;
  }

  button {
    position: absolute;
    inset: 0;
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    padding: 0;
    color: inherit;
    background: none;
    border: 0;
    border-radius: 0;
    cursor: crosshair;
  }

  button[aria-disabled="true"] {
    cursor: not-allowed;
  }

  button:focus-visible {
    z-index: 3;
    outline: 3px solid var(--color-accent);
    outline-offset: -3px;
  }

  /* The crosshair only shows on the square you're about to fire at. */
  button :global(.marker--target) {
    opacity: 0;
  }

  button:not([aria-disabled="true"]):hover {
    background-color: var(--color-accent-soft);
  }

  button:not([aria-disabled="true"]):hover :global(.marker--target),
  button:not([aria-disabled="true"]):focus-visible :global(.marker--target),
  .square--pending :global(.marker--target) {
    opacity: 1;
  }

  .square--pending :global(.marker--target) {
    animation: pulse 700ms ease-in-out infinite alternate;
  }

  @keyframes pulse {
    to {
      transform: scale(0.7);
    }
  }
</style>
