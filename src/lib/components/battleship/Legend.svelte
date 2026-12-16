<script lang="ts">
  import Marker from './Marker.svelte';
</script>

<div class="legend">
  <p class="legend__title">Key</p>
  <ul>
    <li>
      <span class="swatch"><span class="hull"></span></span>
      Ship
    </li>
    <li>
      <span class="swatch"><Marker kind="miss" /></span>
      Miss
    </li>
    <li>
      <span class="swatch"><Marker kind="hit" /></span>
      Hit
    </li>
    <li>
      <span class="swatch"><span class="hull hull--sunk"></span><Marker kind="sunk" /></span>
      Sunk
    </li>
    <li>
      <span class="swatch swatch--last"></span>
      Last shot
    </li>
  </ul>
</div>

<style>
  .legend {
    font-family: var(--font-sans);
    font-size: var(--step--1);
  }

  .legend__title {
    margin: 0 0 var(--space-2);
    font-weight: 700;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
  }

  ul {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2) var(--space-6);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  li {
    display: flex;
    align-items: center;
    gap: var(--space-2);
  }

  .swatch {
    position: relative;
    display: grid;
    place-items: center;
    width: 1.75rem;
    height: 1.75rem;
    background-color: var(--color-surface);
    border: var(--rule-thin);
  }

  .hull {
    position: absolute;
    inset: 14%;
    background-color: var(--color-accent-soft);
    border: 2px solid var(--color-accent);
    border-radius: 40%;
  }

  .hull--sunk {
    background-color: var(--color-text);
    border-color: var(--color-text);
  }

  .swatch--last {
    border: 2px solid var(--color-text);
  }
</style>
