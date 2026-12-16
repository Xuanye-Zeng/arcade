<script lang="ts">
  import type { DiceGameRecord } from '@xuanye-zeng/arcade-core';
  import Icon from '$components/Icon.svelte';
  import { listNames } from '$lib/dice/words';

  let { record, userId = null }: { record: DiceGameRecord; userId?: number | null } = $props();

  const winner = $derived(record.players.find((p) => p.id === record.winner) ?? null);
  const names = $derived(record.players.map((p) => (p.id === userId ? 'you' : p.username)));
  const when = $derived(
    new Date(record.finishedAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
  );
  const result = $derived(
    record.status === 'abandoned'
      ? 'Abandoned'
      : winner?.id === userId
        ? 'You won'
        : `${winner?.username ?? 'Someone'} won`
  );
</script>

<li class="row">
  <div class="row__text">
    <p class="row__title">{result}</p>
    <p class="meta">
      {listNames(names)} &middot; {record.rounds} rounds &middot; {when}
    </p>
  </div>
  <a class="button button--ghost" href="/games/liars-dice/{record.code}/">
    View <span class="visually-hidden">game {record.code}</span>
    <Icon name="icon-arrow" />
  </a>
</li>

<style>
  .row {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-4);
    align-items: center;
    justify-content: space-between;
    padding-block: var(--space-4);
    border-bottom: var(--rule-thin);
  }

  .row__text {
    min-width: 0;
  }

  .row__text p {
    margin: 0;
  }

  .row__title {
    font-family: var(--font-sans);
    font-weight: 700;
  }
</style>
