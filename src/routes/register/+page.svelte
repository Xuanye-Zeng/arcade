<script lang="ts">
  import { enhance } from '$app/forms';
  import { page } from '$app/state';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { PageProps } from './$types';

  let { form }: PageProps = $props();
  let pending = $state(false);
  let preview = $state<string | null>(null);

  const next = $derived(page.url.searchParams.get('next'));
  const loginHref = $derived(next ? `/login/?next=${encodeURIComponent(next)}` : '/login/');

  function showPreview(event: Event & { currentTarget: HTMLInputElement }) {
    if (preview) URL.revokeObjectURL(preview);
    const file = event.currentTarget.files?.[0];
    preview = file && file.type.startsWith('image/') ? URL.createObjectURL(file) : null;
  }

  const submit: SubmitFunction = () => {
    pending = true;
    return async ({ update }) => {
      await update({ reset: false });
      pending = false;
    };
  };
</script>

<svelte:head>
  <title>Register · Xuanye Zeng&rsquo;s Arcade</title>
  <meta name="description" content="Create an account to play Battleship on Xuanye Zeng's Arcade." />
</svelte:head>

<header class="page-head">
  <p class="kicker">Account</p>
  <h1>Register</h1>
  <p class="deck">Make an account to play Battleship against other people.</p>
</header>

<form method="POST" class="form" enctype="multipart/form-data" use:enhance={submit}>
  {#if form?.message}
    <p class="notice notice--error" role="alert">{form.message}</p>
  {/if}

  <div class="field">
    <label for="email">Email</label>
    <input id="email" name="email" type="email" autocomplete="email" required value={form?.email ?? ''} />
  </div>

  <div class="field">
    <label for="username">Username</label>
    <input
      id="username"
      name="username"
      autocomplete="username"
      required
      minlength="3"
      maxlength="20"
      pattern="[A-Za-z0-9_\-]+"
      aria-describedby="username-hint"
      value={form?.username ?? ''}
    />
    <p class="field__hint" id="username-hint">
      3 to 20 letters, numbers, - or _. Other players see this.
    </p>
  </div>

  <div class="field">
    <label for="password">Password</label>
    <input
      id="password"
      name="password"
      type="password"
      autocomplete="new-password"
      required
      minlength="8"
      aria-describedby="password-hint"
    />
    <p class="field__hint" id="password-hint">At least 8 characters.</p>
  </div>

  <div class="field">
    <label for="avatar">Profile picture (optional)</label>
    <div class="avatar-pick">
      {#if preview}
        <img class="avatar-preview" src={preview} width="50" height="50" alt="" />
      {/if}
      <input
        id="avatar"
        name="avatar"
        type="file"
        accept="image/png,image/jpeg,image/webp,image/gif"
        aria-describedby="avatar-hint"
        onchange={showPreview}
      />
    </div>
    <p class="field__hint" id="avatar-hint">
      PNG, JPEG, WebP or GIF, up to 5 MB. It's cropped to a square and shown next to your name.
    </p>
  </div>

  <div>
    <button class="button" type="submit" disabled={pending}>
      {pending ? 'Creating account…' : 'Create account'}
    </button>
  </div>

  <p class="switch">Already have an account? <a href={loginHref}>Log in</a></p>
</form>

<style>
  .avatar-pick {
    display: flex;
    align-items: center;
    gap: var(--space-3);
  }

  .avatar-preview {
    flex: none;
    width: 50px;
    height: 50px;
    object-fit: cover;
    border: var(--rule-strong);
    border-radius: var(--radius);
  }

  .switch {
    margin: 0;
    font-family: var(--font-sans);
    font-size: var(--step--1);
  }
</style>
