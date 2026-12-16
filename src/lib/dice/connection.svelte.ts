import {
  parseServerMessage,
  type Bid,
  type ClientMessage,
  type ErrorCode,
  type RoomView,
  type ServerMessage
} from '@xuanye-zeng/arcade-core';

export type ConnectionState = 'connecting' | 'open' | 'reconnecting' | 'closed';

interface Ticket {
  ticket: string;
  url: string;
}

// reconnect backoff; the last value repeats
const RETRY_MS = [500, 1000, 2000, 4000, 8000];

// retrying won't help with these
const FINAL_ERRORS: ErrorCode[] = ['not_found', 'room_started', 'room_full'];

function isTicket(value: unknown): value is Ticket {
  if (typeof value !== 'object' || value === null) return false;
  const { ticket, url } = value as Record<string, unknown>;
  return typeof ticket === 'string' && typeof url === 'string';
}

function assertNever(value: never): never {
  throw new Error(`Unexpected message: ${JSON.stringify(value)}`);
}

// Every `room` message is the full state for this player, so reconnecting
// is just: new ticket, new socket, join again.
// A spectator skips the ticket: it opens the socket straight away and sends
// `watch`, and the server answers with the room with every hand hidden.
export class DiceConnection {
  state = $state<ConnectionState>('connecting');
  room = $state<RoomView | null>(null);
  // last refused move
  problem = $state<string | null>(null);
  // set when reconnecting can't help
  fatal = $state<string | null>(null);
  // server clock - browser clock
  clockOffset = $state(0);

  readonly code: string;
  readonly spectating: boolean;
  readonly #watchUrl: string | null;
  #socket: WebSocket | null = null;
  #attempt = 0;
  #retryTimer: ReturnType<typeof setTimeout> | null = null;
  #stopped = false;

  constructor(code: string, watchUrl: string | null = null) {
    this.code = code;
    this.#watchUrl = watchUrl;
    this.spectating = watchUrl !== null;
  }

  start(): void {
    this.#stopped = false;
    window.addEventListener('online', this.#reconnectNow);
    void this.#open();
  }

  stop(): void {
    this.#stopped = true;
    window.removeEventListener('online', this.#reconnectNow);
    if (this.#retryTimer) clearTimeout(this.#retryTimer);
    this.#socket?.close(1000, 'page closed');
    this.#socket = null;
    this.state = 'closed';
  }

  bid(bid: Bid): void {
    this.#send({ type: 'bid', payload: bid });
  }

  challenge(): void {
    this.#send({ type: 'challenge', payload: {} });
  }

  startGame(): void {
    this.#send({ type: 'start', payload: {} });
  }

  leave(): void {
    this.#send({ type: 'leave', payload: {} });
  }

  #send(message: ClientMessage): void {
    if (this.#socket?.readyState === WebSocket.OPEN) {
      this.problem = null;
      this.#socket.send(JSON.stringify(message));
    } else {
      this.problem = 'Not connected right now. Wait for it to reconnect and try again.';
    }
  }

  async #open(): Promise<void> {
    if (this.#stopped) return;
    this.state = this.room ? 'reconnecting' : 'connecting';

    if (this.#watchUrl) {
      this.#connect(this.#watchUrl, [{ type: 'watch', payload: { code: this.code } }]);
      return;
    }

    // tickets are single-use, so get a new one each time
    let ticket: Ticket;
    try {
      const response = await fetch('/games/liars-dice/ticket/', { method: 'POST' });
      if (response.status === 401) {
        this.#end('Your session has ended. Log in again to keep playing.');
        return;
      }
      const body: unknown = await response.json();
      if (!response.ok || !isTicket(body)) throw new Error(`ticket request answered ${response.status}`);
      ticket = body;
    } catch {
      this.#retry();
      return;
    }
    if (this.#stopped) return;

    this.#connect(ticket.url, [
      { type: 'auth', payload: { ticket: ticket.ticket } },
      { type: 'join', payload: { code: this.code } }
    ]);
  }

  // Opens the socket and sends `first` as soon as it's open.
  #connect(url: string, first: ClientMessage[]): void {
    const socket = new WebSocket(url);
    this.#socket = socket;

    socket.addEventListener('open', () => {
      for (const message of first) socket.send(JSON.stringify(message));
    });

    socket.addEventListener('message', (event) => {
      let raw: unknown;
      try {
        raw = JSON.parse(String(event.data));
      } catch {
        return;
      }
      const message = parseServerMessage(raw);
      if (message) this.#handle(message);
    });

    socket.addEventListener('close', () => {
      if (this.#socket !== socket) return;
      this.#socket = null;
      if (this.#stopped || this.fatal) {
        this.state = 'closed';
        return;
      }
      this.#retry();
    });
  }

  #handle(message: ServerMessage): void {
    switch (message.type) {
      case 'ready':
      // chat messages only go to /chat sockets
      case 'chat_history':
      case 'chat_message':
        return;
      case 'room':
        this.room = message.payload;
        this.clockOffset = message.payload.serverTime - Date.now();
        this.state = 'open';
        this.#attempt = 0;
        return;
      case 'error':
        if (FINAL_ERRORS.includes(message.payload.code)) {
          this.#end(message.payload.message);
        } else if (message.payload.code !== 'unauthorized') {
          // expired ticket: the retry handles it
          this.problem = message.payload.message;
        }
        return;
      default:
        assertNever(message);
    }
  }

  #retry(): void {
    if (this.#stopped) return;
    this.state = this.room ? 'reconnecting' : 'connecting';
    const delay = RETRY_MS[Math.min(this.#attempt, RETRY_MS.length - 1)];
    this.#attempt += 1;
    this.#retryTimer = setTimeout(() => void this.#open(), delay);
  }

  #end(reason: string): void {
    this.fatal = reason;
    this.stop();
  }

  #reconnectNow = (): void => {
    if (this.#stopped || this.#socket) return;
    if (this.#retryTimer) clearTimeout(this.#retryTimer);
    this.#attempt = 0;
    void this.#open();
  };
}
