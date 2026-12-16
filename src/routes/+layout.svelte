<script lang="ts">
  import '../app.css';
  import { navigating } from '$app/state';
  import SiteHeader from '$components/SiteHeader.svelte';
  import SiteFooter from '$components/SiteFooter.svelte';

  import type { LayoutProps } from './$types';

  let { data, children }: LayoutProps = $props();
</script>

<a class="skip-link" href="#main">Skip to main content</a>

<!-- Shown while a page's data is loading after a link is clicked. -->
{#if navigating.to}
  <div class="loading-bar" aria-hidden="true"></div>
{/if}
<p class="visually-hidden" role="status">{navigating.to ? 'Loading page' : ''}</p>

<SiteHeader user={data.user} />

<main id="main" class="container">
  {@render children()}
</main>

<SiteFooter />

<style>
  .loading-bar {
    position: fixed;
    top: 0;
    left: 0;
    z-index: 200;
    width: 100%;
    height: 4px;
    overflow: hidden;
    /* Fast loads finish before the bar would appear, so it doesn't flicker. */
    animation: appear 0s 150ms both;
  }

  .loading-bar::before {
    content: "";
    display: block;
    width: 40%;
    height: 100%;
    background-color: var(--color-accent);
    animation: sweep 1.1s ease-in-out infinite;
  }

  @keyframes appear {
    from {
      visibility: hidden;
    }
  }

  @keyframes sweep {
    from {
      transform: translateX(-100%);
    }
    to {
      transform: translateX(250%);
    }
  }
</style>
