<script lang="ts">
  /**
   * A user's picture, or their first initial on a plain square when they
   * didn't upload one. Always next to their name, so the image itself is
   * decoration (alt="").
   */
  interface Props {
    user: { id: number; username: string; hasAvatar: boolean };
    size?: number;
  }

  let { user, size = 50 }: Props = $props();
</script>

{#if user.hasAvatar}
  <img class="avatar" src="/avatars/{user.id}" width={size} height={size} alt="" style:--size="{size}px" />
{:else}
  <span class="avatar avatar--initial" style:--size="{size}px" aria-hidden="true">
    {user.username.charAt(0).toUpperCase()}
  </span>
{/if}

<style>
  .avatar {
    flex: none;
    width: var(--size);
    height: var(--size);
    object-fit: cover;
    background-color: var(--color-surface-alt);
    border: var(--rule-strong);
    border-radius: var(--radius);
  }

  .avatar--initial {
    display: inline-grid;
    place-items: center;
    font-family: var(--font-serif);
    font-size: calc(var(--size) * 0.5);
    font-weight: 800;
    line-height: 1;
    color: var(--color-on-accent);
    background-color: var(--color-accent);
    border-color: var(--color-accent);
  }
</style>
