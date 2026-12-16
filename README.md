# The Arcade

Xuanye Zeng's personal site and game arcade, built for the web development
course. It is a SvelteKit app, written in TypeScript, holding a mini
crossword, 2048, two-player Battleship and live multiplayer Liar's Dice, plus
the about and contact pages carried over from Project 1.

The game rules are not in this repository. They live in
[`@xuanye-zeng/arcade-core`](https://www.npmjs.com/package/@xuanye-zeng/arcade-core),
a package of pure functions that this app installs from npm like any other
dependency. Accounts, Battleship and the live Liar's Dice rooms are kept by a
separate Hono API, [`arcade-api`](https://github.com/Xuanye-Zeng/arcade-api).

- **Live site:** https://arcade-cjec.onrender.com
- **Live API:** https://arcade-api-3l63.onrender.com
- **Package repository:** https://github.com/Xuanye-Zeng/arcade-core
- **API repository:** https://github.com/Xuanye-Zeng/arcade-api

Both run on Render's free plan, which puts a service to sleep after 15
minutes without visitors. The first page after that can take about a minute.

## Running it

The crossword and 2048 work on their own. Battleship, Liar's Dice and logging
in need the API running too (see the `arcade-api` README).

```sh
npm install
cp .env.example .env   # API_URL=http://localhost:3000
npm run dev            # development server
npm run check          # svelte-check, then tsc --noEmit
npm test               # the tile tests
npm run build          # Node server into build/
npm start              # run the built server
```

To play Liar's Dice on one machine you need three separate sessions, e.g.
Chrome, a Chrome incognito window and Safari, each logged in as a different
account.

Needs Node 22 or newer.

| Variable | What it is |
| --- | --- |
| `API_URL` | Base address of the API, no trailing slash. Server-side only. The socket address is worked out from it (`https://…` becomes `wss://…/ws`). |
| `ORIGIN` | The site's public address, e.g. `https://arcade.onrender.com`. adapter-node needs it behind Render's proxy, or form posts fail the cross-site check. |
| `BODY_SIZE_LIMIT` | `6M`, so a 5 MB profile picture fits. The default is 512 KB. |

## Deploying

`render.yaml` describes a Render web service: `npm ci && npm run check && npm
test && npm run build`, then `node build`. A type error stops the deploy. Set
`API_URL` and `ORIGIN` on the dashboard. GitHub Actions runs the same checks;
Render does the deploy.

## Pages

| Path | Page |
| --- | --- |
| `/` | Front page: the games, a short intro and the best 2048 score so far |
| `/crossword/` | The Mini, a 5×5 crossword |
| `/2048/` | 2048 |
| `/games/liars-dice/` | Start a room, join one with a code, open rooms, games to watch, your finished games |
| `/games/liars-dice/[code]/` | One room: the lobby, the live game (or watching it), or a finished game's result |
| `/games/liars-dice/ticket/` | `POST` only. Hands the browser a socket ticket (see below) |
| `/high-score/` | Liar's Dice high scores: the top 20 by wins |
| `/chat/` | One chat room for everyone who is logged in |
| `/games/battleship/` | Your games, games waiting for a second player, and recently finished ones |
| `/games/battleship/[id]/` | One game |
| `/login/`, `/register/` | Accounts. `/logout/` takes a POST from the header. |
| `/about/` | Experience, projects, education and skills |
| `/contact/` | Email, GitHub, LinkedIn and location |

## Structure

```
src/
  app.css                     design tokens, base elements, buttons, forms
  app.html                    the shell
  hooks.server.ts             reads the session cookie, asks the API who it is
  routes/                     one folder per page, thin files
    avatars/[id]/+server.ts   profile pictures, proxied from the API
    games/liars-dice/         the room list, a room, and the ticket endpoint
    high-score/ chat/         the high scores and the chat room
    games/battleship/         the game list and the game page
    login/ register/ logout/
  lib/
    server/
      api.ts                  the only code that calls the API over HTTP
      session.ts              the session cookie
      socket.ts               the API's ws:// or wss:// address
    dice/
      connection.svelte.ts    the socket: tickets, reconnecting, the latest room
      words.ts                "3 fives", names, places
    chat/
      connection.svelte.ts    the chat socket: tickets, reconnecting, messages
    battleship.ts             square names (C4), small helpers for the pages
    components/               site chrome and page parts
      dice/                   die, bid form, reveal, players, the live room
      battleship/             board, markers, fleet status, legend, game rows
      crossword/              the crossword, split into four components
      game2048/               the board, tiles, score, arrow pad, seed form
    data/                     nav links, the crossword grid, profile, contact
    state/
      game2048.svelte.ts      the live game (shared, rune-based)
      scoreboard.svelte.ts    the best score, shared across pages
      tiles.ts                pure tile movement, testable in Node
      rng.ts                  seeded random, for replayable games
    attachments/swipe.ts      touch swipes on the 2048 board
static/                       sprite, favicon, portraits, previews
test/tiles.test.ts            node --test, through tsx
```

## Liar's Dice

Rules come from `@xuanye-zeng/arcade-core` 1.4.0: 3 to 6 players, five dice
each, ones are wild (so you only bid on 2 to 6), each bid must raise the last,
the loser of a challenge loses a die and starts the next round, last player
with dice wins.

- Page loads go through this server over HTTP like everything else. The game
  itself runs on a WebSocket from the browser straight to the API.
- The session cookie is httpOnly, so the room page `POST`s to
  `/games/liars-dice/ticket/`. That endpoint asks the API for a ticket (signed,
  30 seconds, single use) and returns it with the socket URL. The browser sends
  it as its first message.
- After every change the server sends each player a `room` message with the
  whole room as that player may see it. `connection.svelte.ts` keeps the latest
  one and the page renders from it, so reconnecting is just: new ticket, new
  socket, `join` again.
- If the socket drops, the client retries after 0.5, 1, 2, 4, then every 8
  seconds (and right away when the browser comes back online). The server keeps
  the seat for 30 seconds; see the API README for what happens after that.
- The bid form uses the package's `isHigherBid`, so illegal bids can't be sent.
  The server checks again anyway.
- Opening a started game's link when you aren't in it makes you a spectator,
  logged in or not. The page connects with `watch` instead of a ticket and
  shows the table, the bids and everyone's dice counts, but no hand and no
  controls. The room list's "Being played now" section links to these.

## High scores and chat

- `/high-score/` loads `GET /api/dice/high-scores`: wins and games played,
  counting finished games only. Ties share a place, and your own row is marked.
- `/chat/` uses the same ticket endpoint and socket as the game, then sends
  `chat_join`. The server answers with the last 50 messages and then sends each
  new one to everyone in the room. Messages are saved, so they're still there
  after a reload. Enter sends, Shift+Enter starts a new line, 500 characters at
  most, one message a second. The list is a `role="log"` region, so screen
  readers announce new messages.

## TypeScript

All of `src/` and `test/` is TypeScript, including every component
(`<script lang="ts">`, typed props). `strict` is on and there's no `any`.
`npm run check` runs `svelte-check` and then `tsc --noEmit`.

Types shared with the API come from the package instead of being redefined
here: the socket messages (`ClientMessage`, `ServerMessage`, `RoomView`) and
the HTTP response bodies (`DiceLists`, `RoomLookup`, `BattleshipGame`,
`Account`, ...). `api<T>()` in `$lib/server/api.ts` is where JSON gets its
type. The `switch` over server messages in `connection.svelte.ts` ends in
`assertNever`, so a new message type in the package breaks the build here
until it's handled.

## Battleship

Everything that decides the game happens on the API: where the ships go, whose
turn it is, whether a shot hits, and when it's over. This app shows the result
and sends clicks.

**No API calls from the browser.** `src/lib/server/api.ts` is the only place
that calls the API over HTTP, and SvelteKit won't let browser code import anything under
`$lib/server`. Pages get their data from `load` functions and change things
through form actions. Even avatar images go through `/avatars/[id]`.

**Sessions.** Logging in gets a token from the API. It goes into an httpOnly,
SameSite=Lax cookie (Secure in production), so page scripts can't read it.
`hooks.server.ts` sends it back to `GET /api/auth/me` on each request to fill
in `locals.user` for the header. Logging out deletes the session on the API
and clears the cookie.

**The board.** Each square of the board you shoot at is a submit button named
`target` with the value `x,y`, inside a form that posts to `?/fire`. That
works with no JavaScript at all; with it, `use:enhance` sends the shot without
reloading the page. `isValidShot` from the package marks squares that can't be
fired at, so a repeat click never leaves the browser (the API would answer 409
anyway).

**Loading, errors and empty lists.** The game list's `load` returns its API
call as an unresolved promise, so the page shows placeholder rows while it
loads, an error with a Try again button if it fails, and a sentence for each
empty list. Buttons say what they're doing while a request is out ("Firing",
"Joining"). Any page load shows a bar at the top after 150ms. Errors from the
API (401, 403, 404, 503) land on `+error.svelte`, which offers a login link
for 401.

**Polling.** While it's the other player's move, or nobody has joined yet, the
game page calls `invalidate('app:game')` every 15 seconds. That re-runs the
page's `load` and updates the boards in place, without reloading the page,
and skips the check while the tab is hidden. There's also a Check now button.

**Animations.** New marks animate in: a miss ripples out, a hit bursts, and
when a ship sinks, every square of it turns over to an X while the hull
darkens. They are Svelte `in:` transitions, so they only play for marks that
appear after the page loads (your own shot, or one that polling picked up),
never for the marks already on the board. With reduced motion turned on, they
don't play at all.

**Profile pictures.** Register takes an optional picture. The API crops it to
100×100 WebP and stores it in Postgres; it's shown at 50×50 in the header,
the game lists and the game page. Without one, you get your first initial on a
blue square.

## 2048

The package answers *what does the board look like now*. The app adds the one
thing a screen needs on top of that: tile identity.

`moveTiles(board, direction)` returns the new board, the points earned, and
where every tile travelled. `src/lib/state/tiles.ts` turns those paths into a
list of tiles with stable ids, so a keyed `{#each}` block slides the same
element from one square to the next instead of tearing it down and building a
new one. A merge is drawn as two tiles arriving in the same square: the one on
top takes the doubled value, the one underneath is marked absorbed and dropped
once the slide finishes.

Because that logic is a plain module with no runes and no DOM, the tests in
`test/tiles.test.ts` play 40 seeded games through to game over and check, after
every single move and spawn, that the tiles on screen say exactly what the
board says.

Other details:

- **Colours.** Eleven tile steps and two more in reserve, all one hue, stepped
  by lightness. The ramp crosses from dark ink to light ink halfway down, so
  each step carries its own ink colour; every pair clears 4.5:1 in light and
  dark mode.
- **Saved games.** The board, the tiles, the score and the seed go into
  `localStorage` after every move, so closing the tab does not lose the game.
  The best score is stored separately and survives New game.
- **Seeds.** `spawn` takes any random function, so a seeded generator makes a
  game replayable. The generator's whole state is one integer, which is what
  lets a seeded game in progress survive a reload.
- **Input.** Arrow keys or W/A/S/D, swipe on touch devices, and on-screen
  arrows below the board on narrow screens.

## The crossword

In Project 1 the crossword was built from HTML form behaviour and CSS
selectors, with no JavaScript. It is now a Svelte component, which adds the
things CSS could not do: the cursor advances as you type, arrow keys move
around the grid, Space switches between across and down, Backspace steps back,
and clicking a clue jumps to the start of its word.

The grid itself is still described by hand only as far as the answers and the
clues go. `src/lib/data/crossword.ts` numbers the squares and works out the
across and down words the way a setter would, so moving a black square does not
mean renumbering clues by hand.

## Accessibility

- Every page is usable with a keyboard alone, with a visible focus ring and a
  skip link as the first stop.
- The Battleship board is a grid with one square in the tab order. Arrow keys
  move, Home and End jump to the ends of a row, Enter or Space fires. Focus
  stays on the square after a shot, and every square has a label like
  "C4, hit" or "B7, Cruiser, sunk".
- Miss, hit and sunk are different shapes (a ring, a starburst, an X on a dark
  hull), so color is never the only difference. A key under the boards says
  which is which.
- Score and game-over changes are announced through an `aria-live` region, and
  so is the crossword's solved state.
- All text clears 4.5:1, including the tile numbers on their coloured
  backgrounds and the Battleship marks on water and on ships, in both light
  and dark mode.
- Lighthouse accessibility is 100 on the home, crossword, 2048, login,
  register, game list and game pages (the game page logged in, at 320px too).
- Every game works from 320px up. At 320px the tab bar has seven tabs, so
  Contact shows as "Email" there, the same way Battleship shows as "Ships".
- Liar's Dice: dice are drawn with pips and labelled ("4", "1, wild",
  "5, counts"), so nothing depends on color. In a reveal, matching dice get a
  thick frame and a tick. The bid form is a number field and a radio group, so
  it works with the keyboard. The status box is `aria-live`, so bids and
  reveals are read out.

## Credits

- Game logic: [`@xuanye-zeng/arcade-core`](https://www.npmjs.com/package/@xuanye-zeng/arcade-core), written for this project.
- Backend: [`arcade-api`](https://github.com/Xuanye-Zeng/arcade-api), written for this project.
- Fonts: [Newsreader](https://fonts.google.com/specimen/Newsreader) and [Libre Franklin](https://fonts.google.com/specimen/Libre+Franklin), via Google Fonts (SIL Open Font License).
- GitHub and LinkedIn icons: [Simple Icons](https://simpleicons.org/) (CC0). All other icons and images are original SVG.
