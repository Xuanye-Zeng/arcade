<script lang="ts">
  import type { Face } from '@xuanye-zeng/arcade-core';

  // face null = hidden die. counts = matched the bid in a reveal.
  interface Props {
    face: Face | null;
    size?: string;
    counts?: boolean;
    // when nearby text already says it
    decorative?: boolean;
  }

  let { face, size = '2.75rem', counts = false, decorative = false }: Props = $props();

  const L = 27;
  const M = 50;
  const R = 73;
  const PIPS: Record<Face, [number, number][]> = {
    1: [[M, M]],
    2: [[L, L], [R, R]],
    3: [[L, L], [M, M], [R, R]],
    4: [[L, L], [R, L], [L, R], [R, R]],
    5: [[L, L], [R, L], [M, M], [L, R], [R, R]],
    6: [[L, L], [R, L], [L, M], [R, M], [L, R], [R, R]]
  };

  const label = $derived(
    face === null ? 'Hidden die' : `${face}${face === 1 ? ', wild' : ''}${counts ? ', counts' : ''}`
  );
</script>

<svg
  class="die"
  class:die--hidden={face === null}
  class:die--counts={counts}
  style:--die-size={size}
  viewBox="0 0 100 100"
  role={decorative ? undefined : 'img'}
  aria-label={decorative ? undefined : label}
  aria-hidden={decorative ? 'true' : undefined}
>
  <rect class="die__body" x="5" y="5" width="90" height="90" rx="18" />
  {#if face === null}
    <text class="die__mark" x="50" y="66" text-anchor="middle">?</text>
  {:else}
    {#each PIPS[face] as [cx, cy], i (i)}
      <circle class="die__pip" {cx} {cy} r={face === 1 ? 13 : 9} />
    {/each}
    {#if face === 1}
      <!-- wild -->
      <circle class="die__ring" cx={M} cy={M} r="22" />
    {/if}
  {/if}
  {#if counts}
    <path class="die__tick" d="M70 14 l6 6 l12 -12" />
  {/if}
</svg>

<style>
  .die {
    flex: none;
    width: var(--die-size);
    height: var(--die-size);
  }

  .die__body {
    fill: var(--color-surface);
    stroke: var(--color-rule-strong);
    stroke-width: 4;
  }

  .die__pip {
    fill: var(--color-text);
  }

  .die__ring {
    fill: none;
    stroke: var(--color-accent);
    stroke-width: 5;
  }

  .die--hidden .die__body {
    fill: var(--color-surface-alt);
    stroke: var(--color-text-muted);
    stroke-dasharray: 10 7;
  }

  .die__mark {
    font-family: var(--font-sans);
    font-size: 48px;
    font-weight: 800;
    fill: var(--color-text-muted);
  }

  .die--counts .die__body {
    fill: var(--color-accent-soft);
    stroke: var(--color-accent);
    stroke-width: 9;
  }

  .die__tick {
    fill: none;
    stroke: var(--color-accent);
    stroke-width: 7;
    stroke-linecap: round;
    stroke-linejoin: round;
  }
</style>
