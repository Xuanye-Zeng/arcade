<script lang="ts">
  import { page } from '$app/state';
  import { navLinks, type NavLink } from '$data/nav';
  import Avatar from './Avatar.svelte';
  import Icon from './Icon.svelte';

  let { user = null }: { user?: App.User | null } = $props();

  const path = $derived(page.url.pathname);

  const isCurrent = (link: NavLink) =>
    link.exact ? path === '/' : path === `${link.href}/` || path.startsWith(`${link.href}/`);

  // Logging in from a page brings you back to it afterwards.
  const loginHref = $derived(
    path.startsWith('/login') || path.startsWith('/register')
      ? '/login/'
      : `/login/?next=${encodeURIComponent(path)}`
  );
</script>

<header class="site-header">
  <div class="masthead container">
    <a class="brand" href="/">
      <Icon name="logo" size="1.75rem" class="brand__mark" />
      <span><span class="brand__owner">Xuanye Zeng&rsquo;s&nbsp;</span>Arcade</span>
    </a>

    <div class="account">
      {#if user}
        <Avatar {user} />
        <span class="account__name">{user.username}</span>
        <form method="POST" action="/logout">
          <button class="account__button" type="submit">
            <Icon name="icon-logout" size="1.25rem" />
            <span class="account__label">Log out</span>
          </button>
        </form>
      {:else}
        <a class="account__link" href={loginHref}>Log in</a>
        <a class="account__link account__link--register" href="/register/">Register</a>
      {/if}
    </div>
  </div>

  <nav class="site-nav" aria-label="Primary">
    <ul class="nav-list container">
      {#each navLinks as link (link.href)}
        <li>
          <a
            class="nav-link"
            class:nav-link--current={isCurrent(link)}
            href={link.exact ? '/' : `${link.href}/`}
            aria-current={isCurrent(link) ? 'page' : undefined}
          >
            <Icon name={link.icon} size="1.375rem" class="nav-icon" />
            {#if link.short}
              <span class="nav-label--short">{link.short}</span>
              <span class="nav-label--full">{link.label}</span>
            {:else}
              {link.label}
            {/if}
          </a>
        </li>
      {/each}
    </ul>
  </nav>
</header>

<style>
  /* Phones: the masthead (brand and account) is a sticky bar at the top and
     the links become a tab bar fixed to the bottom of the screen.
     Wide screens: masthead on top, links in a row underneath, like the
     section bar under a newspaper's nameplate. */
  .site-header {
    position: sticky;
    top: 0;
    z-index: 50;
    padding-top: env(safe-area-inset-top);
    background-color: var(--color-bg);
    border-bottom: var(--rule-double);
  }

  .masthead {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: var(--space-3);
    min-height: var(--header-height);
  }

  .brand {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: var(--space-2);
    min-height: var(--tap-size);
    font-family: var(--font-serif);
    font-size: var(--step-1);
    font-weight: 800;
    line-height: 1;
    letter-spacing: -0.01em;
    color: var(--color-text);
    text-decoration: none;
  }

  .brand :global(.brand__mark) {
    transition: transform var(--transition);
  }

  .brand:hover :global(.brand__mark) {
    transform: rotate(-8deg);
  }

  /* On the narrowest phones only "Arcade" shows; the full name is still read
     out by screen readers. */
  @media (max-width: 29.99em) {
    .brand__owner {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip-path: inset(50%);
      white-space: nowrap;
    }
  }

  .account {
    display: flex;
    align-items: center;
    gap: var(--space-2);
    min-width: 0;
    font-family: var(--font-sans);
    font-size: var(--step--1);
  }

  .account__name {
    min-width: 0;
    max-width: 7rem;
    overflow: hidden;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .account form {
    margin: 0;
  }

  .account__button,
  .account__link {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: var(--space-1);
    min-width: var(--tap-size);
    min-height: var(--tap-size);
    padding: 0 var(--space-2);
    font: inherit;
    font-weight: 700;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-accent);
    text-decoration: none;
    background: none;
    border: 0;
    border-radius: var(--radius);
    cursor: pointer;
  }

  .account__button:hover,
  .account__link:hover {
    background-color: var(--color-accent-soft);
  }

  .account__link--register {
    color: var(--color-on-accent);
    background-color: var(--color-accent);
  }

  .account__link--register:hover {
    background-color: var(--color-accent);
    text-decoration: underline;
  }

  /* Icon only on phones, with the words kept for screen readers. */
  .account__label {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  .nav-list {
    position: fixed;
    right: 0;
    bottom: 0;
    left: 0;
    z-index: 50;
    display: grid;
    grid-template-columns: repeat(7, 1fr);
    width: auto;
    margin: 0;
    padding: 0 0 env(safe-area-inset-bottom);
    list-style: none;
    background-color: var(--color-bg);
    border-top: var(--rule-double);
  }

  .nav-list li {
    max-width: none;
  }

  .nav-link {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: var(--space-1);
    min-height: var(--tabbar-height);
    padding: var(--space-1) 0;
    font-family: var(--font-sans);
    font-size: var(--step--2);
    font-weight: 600;
    text-transform: uppercase;
    color: var(--color-text);
    text-decoration: none;
  }

  .nav-label--full {
    display: none;
  }

  /* Underline bar: shown on hover and on the current page */
  .nav-link::after {
    content: "";
    position: absolute;
    top: 0;
    right: 25%;
    left: 25%;
    height: 3px;
    background-color: currentColor;
    transform: scaleX(0);
    transition: transform var(--transition);
  }

  .nav-link:hover {
    color: var(--color-accent);
  }

  .nav-link:hover::after,
  .nav-link--current::after {
    transform: scaleX(1);
  }

  .nav-link--current {
    font-weight: 800;
    color: var(--color-accent);
  }

  .nav-link:focus-visible {
    outline-offset: -3px;
  }

  @media (min-width: 46em) {
    /* Two rows are too tall to keep pinned, so the header scrolls away. */
    .site-header {
      position: static;
    }

    .account__label {
      position: static;
      width: auto;
      height: auto;
      overflow: visible;
      clip-path: none;
    }

    .account__name {
      max-width: 12rem;
    }

    .site-nav {
      border-top: var(--rule-thin);
    }

    .nav-list {
      position: static;
      display: flex;
      gap: var(--space-1);
      width: min(100% - 2 * var(--gutter), var(--page-width));
      margin-inline: auto;
      padding: 0;
      background-color: transparent;
      border-top: 0;
    }

    .nav-list li:first-child .nav-link {
      padding-left: 0;
    }

    .nav-link {
      flex-direction: row;
      min-height: 2.75rem;
      padding-inline: var(--space-3);
      font-size: var(--step--1);
      letter-spacing: var(--tracking-caps);
    }

    .nav-link::after {
      top: auto;
      right: var(--space-3);
      bottom: var(--space-1);
      left: var(--space-3);
      transform-origin: left;
    }

    .nav-list li:first-child .nav-link::after {
      left: 0;
    }

    .nav-link :global(.nav-icon) {
      display: none;
    }

    .nav-label--short {
      display: none;
    }

    .nav-label--full {
      display: inline;
    }
  }
</style>
