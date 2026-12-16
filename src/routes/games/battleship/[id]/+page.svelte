<script lang="ts">
  import { enhance } from '$app/forms';
  import { invalidate } from '$app/navigation';
  import Board from '$components/battleship/Board.svelte';
  import FleetStatus from '$components/battleship/FleetStatus.svelte';
  import Legend from '$components/battleship/Legend.svelte';
  import PlayerTag from '$components/battleship/PlayerTag.svelte';
  import { blankBoard, playerName, sides, squareName } from '$lib/battleship';
  import type { SubmitFunction } from '@sveltejs/kit';
  import type { BattleshipGame } from '@xuanye-zeng/arcade-core';
  import type { PageProps } from './$types';

  type Seat = BattleshipGame['players'][number];

  // How often to ask the server whether the other player has moved.
  const POLL_MS = 15_000;

  let { data, form }: PageProps = $props();

  const game = $derived(data.game);
  const userId = $derived(data.user?.id ?? null);
  const { me, opponent } = $derived(sides(game, userId));

  const myTurn = $derived(game.status === 'playing' && game.turn === userId);
  const waitingOnOthers = $derived(
    me !== null && (game.status === 'waiting' || (game.status === 'playing' && !myTurn))
  );

  /** The square a shot is on its way to, while the request is out. */
  let firing = $state<{ x: number; y: number } | null>(null);
  let joining = $state(false);
  let checking = $state(false);

  // Polling: while it's someone else's move, re-run this page's load function
  // every 15 seconds. Only the data changes; the page itself isn't reloaded,
  // so focus and scroll position stay put. Skipped while the tab is hidden.
  $effect(() => {
    if (!waitingOnOthers) return;
    const timer = setInterval(() => {
      if (document.visibilityState === 'visible') checkNow();
    }, POLL_MS);
    return () => clearInterval(timer);
  });

  async function checkNow() {
    checking = true;
    try {
      await invalidate('app:game');
    } finally {
      checking = false;
    }
  }

  const fire: SubmitFunction = ({ submitter, cancel }) => {
    if (!myTurn || firing) {
      cancel();
      return;
    }
    const value = submitter instanceof HTMLButtonElement ? submitter.value : '';
    const [x, y] = value.split(',').map(Number);
    firing = { x, y };

    return async ({ update }) => {
      await update({ reset: false });
      firing = null;
      // After a successful action SvelteKit moves focus back to the top of
      // the page. Put it back on the square so keyboard players keep their place.
      document
        .querySelector<HTMLButtonElement>(`button[name="target"][value="${value}"]`)
        ?.focus({ preventScroll: true });
    };
  };

  const join: SubmitFunction = () => {
    joining = true;
    return async ({ update }) => {
      await update();
      joining = false;
    };
  };

  const title = $derived(
    game.players.length === 2
      ? `${game.players[0].username} vs ${game.players[1].username}`
      : `${game.players[0].username}’s game`
  );

  function noteFor(player: Seat) {
    const parts = [];
    if (player.id === userId) parts.push('You');
    if (game.status === 'finished') parts.push(player.id === game.winner ? 'Winner' : 'Fleet sunk');
    else if (game.status === 'playing') parts.push(player.id === game.turn ? 'Firing now' : 'Waiting');
    else parts.push('Opened the game');
    return parts.join(' · ');
  }

  const tone = $derived(
    game.status === 'finished'
      ? me
        ? game.winner === userId
          ? 'won'
          : 'lost'
        : 'over'
      : myTurn
        ? 'turn'
        : 'wait'
  );

  const opponentName = $derived(opponent?.username ?? 'Your opponent');

  const headline = $derived.by(() => {
    if (game.status === 'finished') {
      if (!me) return `${playerName(game, game.winner)} won.`;
      return game.winner === userId ? 'You won!' : 'You lost.';
    }
    if (game.status === 'waiting') {
      return me ? 'Waiting for an opponent.' : `${game.players[0].username} is looking for an opponent.`;
    }
    return myTurn ? 'Your turn.' : `${opponentName}’s turn.`;
  });

  const detail = $derived.by(() => {
    if (game.status === 'finished') {
      if (!me) return 'The game is over, so both fleets are shown in full.';
      return game.winner === userId
        ? `You sank all five of ${opponentName}’s ships.`
        : `${opponentName} sank your whole fleet. Their ships are shown below.`;
    }
    if (game.status === 'waiting') {
      return me
        ? 'Your game is listed under Open games. This page checks every 15 seconds and starts as soon as someone joins.'
        : 'Join to take the second seat. Whoever opened the game fires first.';
    }
    return myTurn
      ? `Pick a square on ${opponentName}’s board.`
      : 'This page checks for their move every 15 seconds.';
  });

  const lastShotText = $derived.by(() => {
    const shot = game.lastShot;
    if (!shot) return '';

    const where = squareName(shot.x, shot.y);
    const shooter = shot.by === userId ? 'You' : playerName(game, shot.by);

    if (shot.sunk) {
      const whose = !me ? 'the' : shot.by === userId ? 'their' : 'your';
      return `${shooter} fired at ${where} and sank ${whose} ${shot.sunk}.`;
    }
    if (shot.result === 'hit' && me && shot.by !== userId) {
      return `${shooter} fired at ${where} and hit your ${me.board?.[shot.y][shot.x].ship ?? 'ship'}.`;
    }
    return `${shooter} fired at ${where}: ${shot.result === 'hit' ? 'a hit' : 'a miss'}.`;
  });

  // A shot lands on the board of whoever didn't fire it.
  function lastShotOn(player: Seat) {
    const shot = game.lastShot;
    return shot && shot.by !== player.id ? shot : null;
  }
</script>

<svelte:head>
  <title>{title} · Battleship · Xuanye Zeng&rsquo;s Arcade</title>
  <meta name="description" content="A game of Battleship on Xuanye Zeng's Arcade." />
</svelte:head>

<header class="page-head">
  <p class="kicker"><a href="/games/battleship/">Battleship</a> · Game #{game.id}</p>
  <h1>{title}</h1>
  <ul class="players">
    {#each game.players as player (player.id)}
      <li><PlayerTag {player} note={noteFor(player)} /></li>
    {/each}
  </ul>
</header>

{#if form?.message}
  <p class="notice notice--error" role="alert">{form.message}</p>
{/if}

<div class="status status--{tone}">
  <div role="status">
    <p class="status__headline">{headline}</p>
    <p>{detail}</p>
    {#if lastShotText}
      <p class="status__last">{lastShotText}</p>
    {/if}
  </div>
  {#if waitingOnOthers}
    <button class="check" type="button" onclick={checkNow} disabled={checking}>
      {checking ? 'Checking…' : 'Check now'}
    </button>
  {/if}
</div>

{#if me}
  <div class="boards">
    <section class="side" aria-labelledby="target-title">
      <p class="kicker">Your shots</p>
      <h2 id="target-title">{opponent ? `${opponent.username}’s board` : 'No opponent yet'}</h2>

      {#if opponent}
        <form method="POST" action="?/fire" use:enhance={fire}>
          <Board
            board={opponent.board ?? blankBoard()}
            label="{opponent.username}’s board, where your shots land"
            variant="target"
            interactive={game.status === 'playing'}
            canFire={myTurn && !firing}
            lastShot={lastShotOn(opponent)}
            pending={firing}
          />
        </form>
        <FleetStatus board={opponent.board ?? blankBoard()} title="{opponent.username}’s fleet" />
      {:else}
        <Board board={blankBoard()} label="Empty board, waiting for an opponent" variant="target" />
      {/if}
    </section>

    <section class="side" aria-labelledby="own-title">
      <p class="kicker">Your fleet</p>
      <h2 id="own-title">Your board</h2>
      <Board board={me.board ?? blankBoard()} label="Your board and your ships" lastShot={lastShotOn(me)} />
      <FleetStatus board={me.board ?? blankBoard()} title="Your fleet" />
    </section>
  </div>
{:else if game.status === 'finished'}
  <div class="boards">
    {#each game.players as player, i (player.id)}
      <section class="side" aria-labelledby="board-{i}">
        <p class="kicker">{player.id === game.winner ? 'Winner' : 'Sunk'}</p>
        <h2 id="board-{i}">{player.username}&rsquo;s fleet</h2>
        <Board board={player.board ?? blankBoard()} label="{player.username}’s board" lastShot={lastShotOn(player)} />
        <FleetStatus board={player.board ?? blankBoard()} title="{player.username}’s fleet" />
      </section>
    {/each}
  </div>
{:else}
  <form method="POST" action="?/join" class="join" use:enhance={join}>
    <button class="button" type="submit" disabled={joining}>
      {joining ? 'Joining…' : `Join ${game.players[0].username}’s game`}
    </button>
  </form>
{/if}

<div class="legend-wrap">
  <Legend />
</div>

<style>
  .page-head .kicker a {
    color: inherit;
  }

  .players {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-4) var(--space-8);
    margin: var(--space-4) 0 0;
    padding: 0;
    list-style: none;
  }

  .players li {
    min-width: 0;
    max-width: 100%;
  }

  .status {
    display: flex;
    flex-wrap: wrap;
    gap: var(--space-3) var(--space-6);
    align-items: center;
    justify-content: space-between;
    margin-bottom: var(--space-8);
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
    margin-bottom: var(--space-1) !important;
    font-family: var(--font-serif);
    font-size: var(--step-3);
    font-weight: 800;
    line-height: var(--leading-tight);
  }

  .status__last {
    margin-top: var(--space-2) !important;
    font-weight: 600;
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

  .check {
    min-height: var(--tap-size);
    padding: 0 var(--space-4);
    font-family: var(--font-sans);
    font-size: var(--step--1);
    font-weight: 700;
    letter-spacing: var(--tracking-caps);
    text-transform: uppercase;
    color: var(--color-accent);
    background: none;
    border: 2px solid var(--color-accent);
    border-radius: var(--radius);
    cursor: pointer;
  }

  .check:hover {
    background-color: var(--color-accent-soft);
  }

  .boards {
    display: grid;
    gap: var(--space-12);
  }

  .side {
    display: grid;
    gap: var(--space-4);
    align-content: start;
    min-width: 0;
  }

  .side .kicker {
    margin: 0;
  }

  .side h2 {
    margin: 0;
    font-size: var(--step-2);
  }

  .join {
    margin-bottom: var(--space-8);
  }

  .legend-wrap {
    margin-top: var(--space-8);
    padding-top: var(--space-4);
    border-top: var(--rule-thin);
  }

  @media (min-width: 52em) {
    .boards {
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: var(--space-8);
    }
  }
</style>
