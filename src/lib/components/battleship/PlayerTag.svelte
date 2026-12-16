<script lang="ts">
  import Avatar from '$components/Avatar.svelte';

  /** Avatar and name, with an optional note underneath ("Your turn"). */
  let {
    player,
    note = ''
  }: { player: { id: number; username: string; hasAvatar: boolean }; note?: string } = $props();
</script>

<span class="player">
  <Avatar user={player} />
  <span class="player__text">
    <span class="player__name">{player.username}</span>
    {#if note}
      <span class="player__note">{note}</span>
    {/if}
  </span>
</span>

<style>
  .player {
    display: inline-flex;
    align-items: center;
    gap: var(--space-3);
    min-width: 0;
  }

  .player__text {
    display: grid;
    min-width: 0;
  }

  .player__name {
    overflow: hidden;
    font-family: var(--font-sans);
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  .player__note {
    font-family: var(--font-sans);
    font-size: var(--step--1);
    color: var(--color-text-muted);
  }
</style>
