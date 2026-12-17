<script lang="ts">
  import { onMount, tick } from 'svelte';
  import { invalidateAll } from '$app/navigation';
  import { CHAT_MAX_LENGTH } from '@xuanye-zeng/arcade-core';
  import { ChatConnection } from '$lib/chat/connection.svelte';
  import type { PageProps } from './$types';

  let { data }: PageProps = $props();
  const userId = $derived(data.user?.id ?? null);

  const chat = new ChatConnection();
  onMount(() => {
    chat.start();
    // Logging in as someone else in another tab changes the cookie, not this
    // tab's socket. Coming back to the tab re-reads who is logged in.
    const onVisible = () => {
      if (document.visibilityState === 'visible') void invalidateAll();
    };
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      document.removeEventListener('visibilitychange', onVisible);
      chat.stop();
    };
  });

  // The socket and the page disagree about who is logged in. Re-read the
  // session first (the page may be the stale side), and only if the socket is
  // still someone else, start over with a new ticket.
  let checking = false;
  $effect(() => {
    if (!chat.me || userId === null || chat.me.userId === userId || checking) return;
    checking = true;
    void invalidateAll().then(() => {
      checking = false;
      if (chat.me && userId !== null && chat.me.userId !== userId) chat.restart();
    });
  });

  // "You" is whoever the socket actually belongs to
  const myId = $derived(chat.me?.userId ?? null);

  let text = $state('');
  let log: HTMLElement | undefined = $state();
  // only follow new messages if the reader was already at the bottom
  let pinned = true;

  function onScroll() {
    if (!log) return;
    pinned = log.scrollHeight - log.scrollTop - log.clientHeight < 40;
  }

  $effect(() => {
    void chat.messages.length;
    if (!pinned) return;
    void tick().then(() => log?.scrollTo({ top: log.scrollHeight }));
  });

  const remaining = $derived(CHAT_MAX_LENGTH - text.length);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    const trimmed = text.trim();
    if (!trimmed) return;
    if (chat.send(trimmed)) {
      text = '';
      pinned = true;
    }
  }

  function onKeydown(event: KeyboardEvent) {
    // Enter sends, Shift+Enter makes a new line
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      (event.currentTarget as HTMLTextAreaElement).form?.requestSubmit();
    }
  }

  const timeFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeStyle: 'short' });
</script>

<svelte:head>
  <title>Chat · Xuanye Zeng&rsquo;s Arcade</title>
  <meta name="description" content="One chat room for everyone who plays in the arcade." />
</svelte:head>

<header class="page-head">
  <p class="kicker">The Arcade</p>
  <h1>Chat room</h1>
  <p class="deck">One room for everyone. Messages are kept, so you can catch up on what you missed.</p>
</header>

{#if chat.fatal}
  <div class="notice notice--error" role="alert">
    <p>{chat.fatal}</p>
    <p><a href="/login/?next=%2Fchat%2F">Log in</a></p>
  </div>
{:else}
  {#if chat.state === 'reconnecting'}
    <p class="notice" role="status">Connection lost. Reconnecting…</p>
  {/if}

  <section class="chat" aria-labelledby="log-title">
    <h2 id="log-title" class="visually-hidden">Messages</h2>
    <!-- role=log reads new messages out politely. tabindex lets keyboard users scroll it. -->
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div class="log" role="log" aria-live="polite" tabindex="0" bind:this={log} onscroll={onScroll}>
      {#if chat.state === 'connecting' && chat.messages.length === 0}
        <p class="meta">Loading messages…</p>
      {:else if chat.messages.length === 0}
        <p class="meta">No messages yet. Say hello.</p>
      {:else}
        <ol class="messages">
          {#each chat.messages as message (message.id)}
            <li class="message" class:message--mine={message.userId === myId}>
              <p class="message__head">
                <span class="message__who">{message.userId === myId ? 'You' : message.username}</span>
                <time datetime={message.sentAt}>{timeFormat.format(new Date(message.sentAt))}</time>
              </p>
              <p class="message__text">{message.text}</p>
            </li>
          {/each}
        </ol>
      {/if}
    </div>

    <form class="compose" onsubmit={submit}>
      <label for="message" class="compose__label">Message</label>
      <textarea
        id="message"
        class="compose__input"
        rows="2"
        maxlength={CHAT_MAX_LENGTH}
        bind:value={text}
        onkeydown={onKeydown}
        aria-describedby="message-hint"
      ></textarea>
      <div class="compose__row">
        <p id="message-hint" class="meta">
          {#if chat.me}Posting as <strong>{chat.me.username}</strong>.{' '}{/if}Enter to send, Shift+Enter
          for a new line. {remaining} characters left.
        </p>
        <button class="button" type="submit" disabled={text.trim().length === 0 || chat.state !== 'open'}>
          Send
        </button>
      </div>
      {#if chat.problem}
        <p class="notice notice--error" role="alert">{chat.problem}</p>
      {/if}
    </form>
  </section>
{/if}

<style>
  .chat {
    display: grid;
    gap: var(--space-4);
    max-width: 44rem;
  }

  .log {
    height: min(60vh, 32rem);
    overflow-y: auto;
    padding: var(--space-3);
    background-color: var(--color-surface);
    border: var(--rule-thin);
  }

  .log:focus-visible {
    outline: var(--focus-ring);
    outline-offset: 2px;
  }

  .messages {
    display: grid;
    gap: var(--space-3);
    margin: 0;
    padding: 0;
    list-style: none;
  }

  .message {
    padding: var(--space-2) var(--space-3);
    border-left: 4px solid var(--color-rule-strong);
  }

  .message--mine {
    background-color: var(--color-accent-soft);
    border-left-color: var(--color-accent);
  }

  .message p {
    margin: 0;
  }

  .message__head {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    align-items: baseline;
    font-family: var(--font-sans);
    font-size: var(--step--1);
  }

  .message__who {
    font-weight: 800;
  }

  .message__head time {
    color: var(--color-text-muted);
  }

  .message__text {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  .compose {
    display: grid;
    gap: var(--space-2);
  }

  .compose__label {
    font-family: var(--font-sans);
    font-weight: 700;
  }

  .compose__input {
    width: 100%;
    min-height: var(--tap-size);
    padding: var(--space-2);
    font: inherit;
    color: var(--color-text);
    background-color: var(--color-surface);
    border: var(--rule-strong);
    resize: vertical;
  }

  .compose__input:focus-visible {
    outline: var(--focus-ring);
    outline-offset: 2px;
  }

  .compose__row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
    justify-content: space-between;
  }

  .compose__row .meta {
    margin: 0;
  }
</style>
