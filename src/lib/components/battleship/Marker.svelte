<script lang="ts">
  import { prefersReducedMotion } from 'svelte/motion';
  import type { TransitionConfig } from 'svelte/transition';

  /**
   * The mark on a square: 'miss', 'hit', 'sunk' or 'target'. Each one is a
   * different shape, so they can be told apart without color.
   *
   * The intro only plays when a mark appears after the page has loaded (a
   * shot just fired, or one picked up by polling), not for marks that were
   * already there.
   */
  let { kind }: { kind: 'miss' | 'hit' | 'sunk' | 'target' | null } = $props();

  function splash(_node: Element, { duration = 450 } = {}): TransitionConfig {
    return {
      duration: prefersReducedMotion.current ? 0 : duration,
      css: (t: number) => `transform: scale(${0.2 + 0.8 * t}); opacity: ${t};`
    };
  }

  function blast(_node: Element, { duration = 500 } = {}): TransitionConfig {
    return {
      duration: prefersReducedMotion.current ? 0 : duration,
      css: (t: number, u: number) => `transform: scale(${1 + u * 1.2}) rotate(${u * -60}deg); opacity: ${t};`
    };
  }
</script>

{#if kind === 'miss'}
  <svg class="marker marker--miss" viewBox="0 0 24 24" aria-hidden="true" in:splash>
    <circle cx="12" cy="12" r="3.2" fill="currentColor" />
    <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" stroke-width="1.6" />
  </svg>
{:else if kind === 'hit'}
  <svg class="marker marker--hit" viewBox="0 0 24 24" aria-hidden="true" in:blast>
    <path
      fill="currentColor"
      d="M12 1.5l1.7 6.4 5.7-3.3-3.3 5.7 6.4 1.7-6.4 1.7 3.3 5.7-5.7-3.3-1.7 6.4-1.7-6.4-5.7 3.3 3.3-5.7-6.4-1.7 6.4-1.7-3.3-5.7 5.7 3.3z"
    />
  </svg>
{:else if kind === 'sunk'}
  <svg class="marker marker--sunk" viewBox="0 0 24 24" aria-hidden="true" in:blast>
    <path
      d="M6 6l12 12M18 6L6 18"
      fill="none"
      stroke="currentColor"
      stroke-width="3.5"
      stroke-linecap="round"
    />
  </svg>
{:else if kind === 'target'}
  <svg class="marker marker--target" viewBox="0 0 24 24" aria-hidden="true">
    <g fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round">
      <circle cx="12" cy="12" r="6.5" />
      <path d="M12 2v5M12 17v5M2 12h5M17 12h5" />
    </g>
  </svg>
{/if}

<style>
  .marker {
    position: relative;
    z-index: 1;
    width: 70%;
    height: 70%;
  }

  .marker--miss {
    width: 60%;
    height: 60%;
    color: var(--color-text-muted);
  }

  .marker--hit {
    color: var(--color-error);
  }

  .marker--sunk {
    color: var(--color-bg);
  }

  .marker--target {
    color: var(--color-accent);
  }
</style>
