<script lang="ts">
  import { onMount } from 'svelte';
  import { goto } from '$app/navigation';
  import { MIN_PLAYERS, type RoomView } from '@xuanye-zeng/arcade-core';
  import { DiceConnection } from '$lib/dice/connection.svelte';
  import { bidText, listNames, nameOf, possessive } from '$lib/dice/words';
  import BidForm from './BidForm.svelte';
  import Die from './Die.svelte';
  import Members from './Members.svelte';
  import RevealPanel from './RevealPanel.svelte';

  interface Props {
    code: string;
    shareUrl: string;
    // not in this game: watch with every hand hidden
    spectating?: boolean;
    watchUrl?: string | null;
  }

  let { code, shareUrl, spectating = false, watchUrl = null }: Props = $props();

  // svelte-ignore state_referenced_locally
  const connection = new DiceConnection(code, spectating ? watchUrl : null);
  onMount(() => {
    connection.start();
    return () => connection.stop();
  });

  // ticks the countdowns
  let now = $state(Date.now());
  onMount(() => {
    const timer = setInterval(() => (now = Date.now()), 250);
    return () => clearInterval(timer);
  });
  const serverNow = $derived(now + connection.clockOffset);

  const room = $derived(connection.room);
  const game = $derived(room?.game ?? null);
  const you = $derived(room?.you ?? -1);
  const members = $derived(room?.members ?? []);
  const lastBid = $derived(game?.bids.at(-1) ?? null);
  const myDice = $derived(game?.yourDice ?? []);
  const imOut = $derived(game !== null && !spectating && myDice.length === 0);
  const myTurn = $derived(game?.phase === 'bidding' && game.turn === you);
  const connectedCount = $derived(members.filter((m) => m.connected).length);
  const canStart = $derived(room?.status === 'waiting' && connectedCount >= MIN_PLAYERS);
  const nextRoundIn = $derived(
    room?.nextRoundAt ? Math.max(0, Math.ceil((room.nextRoundAt - serverNow) / 1000)) : null
  );

  const name = (id: number | null) => nameOf(members, id, you);

  // Also the aria-live region, so bids and reveals get read out.
  const status = $derived.by((): { tone: string; headline: string; detail: string } => {
    if (!room) return { tone: 'wait', headline: 'Connecting…', detail: '' };

    if (room.status === 'waiting' && spectating) {
      return { tone: 'wait', headline: 'Waiting for players.', detail: 'The game hasn’t started yet.' };
    }

    if (room.status === 'waiting') {
      const missing = MIN_PLAYERS - connectedCount;
      return {
        tone: canStart ? 'turn' : 'wait',
        headline: canStart ? 'Ready when you are.' : 'Waiting for players.',
        detail: canStart
          ? `${connectedCount} players here. Anyone in the room can start the game.`
          : `${missing} more ${missing === 1 ? 'player needs' : 'players need'} to join before the game can start. Share the code below.`
      };
    }

    if (!game) return { tone: 'wait', headline: '', detail: '' };

    if (room.status === 'finished') {
      if (game.winner === null) {
        return { tone: 'over', headline: 'Game abandoned.', detail: 'Everyone left before it ended, so nobody won.' };
      }
      return {
        tone: game.winner === you ? 'won' : imOut ? 'lost' : 'over',
        headline: game.winner === you ? 'You won!' : `${name(game.winner)} won.`,
        detail: `Last player holding dice after ${game.round} ${game.round === 1 ? 'round' : 'rounds'}.`
      };
    }

    if (game.phase === 'reveal' && game.reveal) {
      const r = game.reveal;
      const caught = !r.bidStands;
      return {
        tone: r.loser === you ? 'lost' : 'wait',
        headline: `${name(r.challenger)} called liar on ${possessive(name(r.bidder))} ${bidText(r.bid)}.`,
        detail: `There ${r.count === 1 ? 'was' : 'were'} ${r.count}. ${caught ? 'The bid was a lie' : 'The bid held'}, so ${name(r.loser) === 'You' ? 'you lose' : `${name(r.loser)} loses`} a die.`
      };
    }

    const last = lastBid ? `${name(lastBid.playerId)} bid ${bidText(lastBid.bid)}.` : 'Nobody has bid yet this round.';
    if (myTurn) {
      return {
        tone: 'turn',
        headline: 'Your turn.',
        detail: lastBid ? `${last} Raise it, or call liar.` : 'You open the round. Make the first bid.'
      };
    }
    return {
      tone: imOut ? 'over' : 'wait',
      headline: imOut ? `You’re out. ${name(game.turn)} is bidding.` : `${name(game.turn)} is bidding.`,
      detail: last
    };
  });

  let confirmingLeave = $state(false);
  let copied = $state(false);

  async function copyLink() {
    try {
      await navigator.clipboard.writeText(shareUrl);
      copied = true;
      setTimeout(() => (copied = false), 2000);
    } catch {
      copied = false;
    }
  }

  function leave() {
    connection.leave();
    connection.stop();
    void goto('/games/liars-dice/');
  }
</script>

{#if connection.fatal}
  <div class="notice notice--error" role="alert">
    <p>{connection.fatal}</p>
    <p><a href="/games/liars-dice/">Back to the rooms</a></p>
  </div>
{:else}
  {#if connection.state === 'reconnecting'}
    <p class="notice" role="status">
      Connection lost. Reconnecting…{spectating ? '' : ' Your seat is kept for 30 seconds.'}
    </p>
  {/if}

  {#if spectating}
    <p class="notice watching">
      <strong>You&rsquo;re watching.</strong> Everyone&rsquo;s dice stay hidden until someone calls liar.
    </p>
  {/if}

  <div class="status status--{status.tone}" aria-live="polite">
    <p class="status__headline">{status.headline}</p>
    {#if status.detail}<p>{status.detail}</p>{/if}
    {#if nextRoundIn !== null && room?.status === 'playing'}
      <p class="status__timer">Next round in {nextRoundIn}s</p>
    {/if}
  </div>

  {#if connection.problem}
    <p class="notice notice--error" role="alert">{connection.problem}</p>
  {/if}

  {#if room}
    <div class="layout">
      <div class="main">
        {#if room.status === 'waiting'}
          <section class="share" aria-labelledby="share-title">
            <h2 id="share-title" class="side-title">Invite players</h2>
            <p class="share__code">
              <span class="meta">Room code</span>
              <span class="code">{room.code}</span>
            </p>
            <p class="share__link">
              <span class="visually-hidden">Link:</span>
              <a href={shareUrl}>{shareUrl}</a>
            </p>
            <button class="button button--ghost" type="button" onclick={copyLink}>
              {copied ? 'Copied' : 'Copy link'}
            </button>
            <span class="visually-hidden" role="status">{copied ? 'Link copied' : ''}</span>
          </section>

          {#if !spectating}
            <div class="actions">
              <button class="button" type="button" disabled={!canStart} onclick={() => connection.startGame()}>
                Start the game
              </button>
              <button class="button button--ghost" type="button" onclick={leave}>Leave room</button>
            </div>
          {/if}
          {#if !canStart && !spectating}
            <p class="meta">Liar&rsquo;s Dice needs at least {MIN_PLAYERS} connected players.</p>
          {/if}
        {:else if game}
          {#if room.status === 'playing' && !imOut && !spectating}
            <section aria-labelledby="hand-title">
              <h2 id="hand-title" class="side-title">Your dice</h2>
              {#key game.round}
                <div class="hand" class:hand--roll={game.phase === 'bidding'}>
                  {#each myDice as face, i (i)}
                    <Die {face} size="clamp(2.5rem, 14vw, 3.25rem)" />
                  {/each}
                </div>
              {/key}
              <p class="meta">
                Round {game.round} &middot; {game.totalDice} dice on the table &middot; ones are wild
              </p>
            </section>
          {/if}

          {#if spectating && room.status === 'playing'}
            <p class="meta">
              Round {game.round} &middot; {game.totalDice} dice on the table &middot; ones are wild
            </p>
          {/if}

          {#if myTurn && room.status === 'playing'}
            <section class="turn" aria-labelledby="turn-title">
              <h2 id="turn-title" class="side-title">Your move</h2>
              <BidForm
                previous={lastBid?.bid ?? null}
                totalDice={game.totalDice}
                onbid={(bid) => connection.bid(bid)}
                onchallenge={() => connection.challenge()}
              />
            </section>
          {/if}

          {#if game.reveal && (game.phase !== 'bidding' || room.status === 'finished')}
            <RevealPanel
              reveal={game.reveal}
              {members}
              {you}
              title={room.status === 'finished' ? 'The last reveal' : 'Everyone’s dice'}
            />
          {/if}

          {#if game.phase === 'bidding' && game.bids.length > 0}
            <section aria-labelledby="bids-title">
              <h2 id="bids-title" class="side-title">Bids this round</h2>
              <ol class="bids">
                {#each game.bids as record, i (i)}
                  <li class:bids__latest={i === game.bids.length - 1}>
                    <span class="bids__who">{name(record.playerId)}</span>
                    <span class="bids__what">{bidText(record.bid)}</span>
                  </li>
                {/each}
              </ol>
            </section>
          {/if}

          {#if room.status === 'finished'}
            <section aria-labelledby="standings-title">
              <h2 id="standings-title" class="side-title">Final standings</h2>
              <ol class="standings">
                {#each [game.winner, ...[...game.eliminated].reverse()].filter((id) => id !== null) as id (id)}
                  <li>{name(id)}</li>
                {/each}
              </ol>
            </section>
            <p><a class="button" href="/games/liars-dice/">Back to the rooms</a></p>
          {:else if spectating}
            <p><a class="button button--ghost" href="/games/liars-dice/">Back to the rooms</a></p>
          {:else if !imOut}
            <div class="actions">
              {#if confirmingLeave}
                <span class="meta">Leaving now counts as losing.</span>
                <button class="button button--ghost" type="button" onclick={leave}>Leave and forfeit</button>
                <button class="button button--ghost" type="button" onclick={() => (confirmingLeave = false)}>
                  Stay
                </button>
              {:else}
                <button class="button button--ghost" type="button" onclick={() => (confirmingLeave = true)}>
                  Leave game
                </button>
              {/if}
            </div>
          {/if}
        {/if}
      </div>

      <aside class="side" aria-labelledby="people-title">
        <h2 id="people-title" class="side-title">
          {room.status === 'waiting' ? 'In the room' : 'At the table'}
        </h2>
        <p class="visually-hidden">
          {listNames(members.filter((m) => m.connected).map((m) => m.name))} connected.
        </p>
        <Members {members} {game} {you} {serverNow} />
      </aside>
    </div>
  {/if}
{/if}

<style>
  .status {
    display: grid;
    gap: var(--space-1);
    margin-bottom: var(--space-6);
    padding: var(--space-4) var(--space-6);
    font-family: var(--font-sans);
    font-size: var(--step--1);
    background-color: var(--color-surface);
    border: var(--rule-thin);
    border-left: 6px solid var(--color-rule-strong);
  }

  .status p {
    margin: 0;
    max-width: 60ch;
  }

  .status__headline {
    font-family: var(--font-serif);
    font-size: var(--step-3);
    font-weight: 800;
    line-height: var(--leading-tight);
  }

  .watching {
    margin-bottom: var(--space-6);
  }

  .status__timer {
    font-weight: 700;
    font-variant-numeric: tabular-nums;
  }

  .status--turn {
    border-left-color: var(--color-accent);
  }

  .status--turn .status__headline {
    color: var(--color-accent);
  }

  .status--won {
    border-left-color: var(--color-success);
  }

  .status--won .status__headline {
    color: var(--color-success);
  }

  .status--lost {
    border-left-color: var(--color-error);
  }

  .status--lost .status__headline {
    color: var(--color-error);
  }

  .layout {
    display: grid;
    gap: var(--space-8);
    align-items: start;
  }

  .main {
    display: grid;
    gap: var(--space-8);
    min-width: 0;
  }

  .side {
    min-width: 0;
  }

  .side-title {
    margin-bottom: var(--space-3);
    padding-top: var(--space-2);
    font-size: var(--step-2);
    border-top: var(--rule-double);
  }

  .share {
    display: grid;
    gap: var(--space-3);
    justify-items: start;
  }

  .share p {
    margin: 0;
  }

  .share__code {
    display: grid;
  }

  .code {
    font-family: var(--font-sans);
    font-size: var(--step-5);
    font-weight: 800;
    letter-spacing: 0.12em;
    font-variant-numeric: tabular-nums;
  }

  .share__link {
    max-width: 100%;
    overflow-wrap: anywhere;
    font-family: var(--font-sans);
    font-size: var(--step--1);
  }

  .actions {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3);
    align-items: center;
  }

  .actions .meta {
    margin: 0;
  }

  .button[disabled] {
    cursor: not-allowed;
    opacity: 0.55;
  }

  .hand {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-2);
    margin-bottom: var(--space-2);
  }

  .hand--roll :global(.die) {
    animation: tumble 420ms ease-out both;
  }

  .hand--roll :global(.die:nth-child(2)) {
    animation-delay: 40ms;
  }

  .hand--roll :global(.die:nth-child(3)) {
    animation-delay: 80ms;
  }

  .hand--roll :global(.die:nth-child(4)) {
    animation-delay: 120ms;
  }

  .hand--roll :global(.die:nth-child(5)) {
    animation-delay: 160ms;
  }

  @keyframes tumble {
    from {
      opacity: 0;
      transform: translateY(-0.75rem) rotate(-90deg);
    }
  }

  .turn {
    padding: var(--space-4);
    background-color: var(--color-surface);
    border: var(--rule-thin);
    border-top: 4px solid var(--color-accent);
  }

  .turn .side-title {
    padding-top: 0;
    border-top: 0;
  }

  .bids,
  .standings {
    margin: 0;
    padding-left: 1.5em;
    font-family: var(--font-sans);
  }

  .bids li,
  .standings li {
    padding-block: var(--space-1);
  }

  .bids__who {
    font-weight: 700;
  }

  .bids__who::after {
    content: ": ";
  }

  .bids__latest {
    font-weight: 700;
    text-decoration: underline;
    text-decoration-thickness: 2px;
    text-underline-offset: 4px;
  }

  .standings li::marker {
    font-weight: 800;
    color: var(--color-accent);
  }

  @media (min-width: 52em) {
    .layout {
      grid-template-columns: minmax(0, 3fr) minmax(16rem, 2fr);
    }
  }
</style>
