import { parseServerMessage, type ChatMessage, type ClientMessage, type ServerMessage } from '@xuanye-zeng/arcade-core';

export type ChatState = 'connecting' | 'open' | 'reconnecting' | 'closed';

interface Ticket {
  ticket: string;
  url: string;
}

const RETRY_MS = [500, 1000, 2000, 4000, 8000];

function isTicket(value: unknown): value is Ticket {
  if (typeof value !== 'object' || value === null) return false;
  const { ticket, url } = value as Record<string, unknown>;
  return typeof ticket === 'string' && typeof url === 'string';
}

function assertNever(value: never): never {
  throw new Error(`Unexpected message: ${JSON.stringify(value)}`);
}

// Merges by id and keeps the order the server gave them. The history and a
// live message can overlap when someone posts while the history is loading.
function merge(current: ChatMessage[], incoming: ChatMessage[]): ChatMessage[] {
  const byId = new Map(current.map((m) => [m.id, m]));
  for (const message of incoming) byId.set(message.id, message);
  return [...byId.values()].sort((a, b) => a.id - b.id);
}

// The /chat socket: same ticket flow as a Liar's Dice room, then chat_join.
// On every (re)connect the server sends the history again.
export class ChatConnection {
  state = $state<ChatState>('connecting');
  messages = $state<ChatMessage[]>([]);
  problem = $state<string | null>(null);
  fatal = $state<string | null>(null);
  // who the server says this socket belongs to, from its `ready` message
  me = $state<{ userId: number; username: string } | null>(null);

  #socket: WebSocket | null = null;
  #attempt = 0;
  #retryTimer: ReturnType<typeof setTimeout> | null = null;
  #stopped = false;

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
    this.me = null;
    this.state = 'closed';
  }

  // A new socket with a new ticket, e.g. after logging in as someone else in
  // another tab. The messages stay on screen; the history comes again anyway.
  restart(): void {
    this.stop();
    this.fatal = null;
    this.start();
  }

  // false when there's no open socket to send on
  send(text: string): boolean {
    if (this.#socket?.readyState !== WebSocket.OPEN) {
      this.problem = 'Not connected right now. Wait for it to reconnect and try again.';
      return false;
    }
    this.problem = null;
    const message: ClientMessage = { type: 'chat_send', payload: { text } };
    this.#socket.send(JSON.stringify(message));
    return true;
  }

  async #open(): Promise<void> {
    if (this.#stopped) return;
    this.state = this.messages.length > 0 ? 'reconnecting' : 'connecting';

    let ticket: Ticket;
    try {
      const response = await fetch('/games/liars-dice/ticket/', { method: 'POST' });
      if (response.status === 401) {
        this.#end('Your session has ended. Log in again to chat.');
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

    const socket = new WebSocket(ticket.url);
    this.#socket = socket;

    socket.addEventListener('open', () => {
      const first: ClientMessage[] = [
        { type: 'auth', payload: { ticket: ticket.ticket } },
        { type: 'chat_join', payload: {} }
      ];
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
      case 'chat_history':
        this.messages = merge(this.messages, message.payload.messages);
        this.state = 'open';
        this.#attempt = 0;
        return;
      case 'chat_message':
        this.messages = merge(this.messages, [message.payload]);
        return;
      case 'error':
        // an expired ticket is handled by the retry
        if (message.payload.code !== 'unauthorized') this.problem = message.payload.message;
        return;
      case 'ready':
        this.me = message.payload;
        return;
      case 'room':
        return;
      default:
        assertNever(message);
    }
  }

  #retry(): void {
    if (this.#stopped) return;
    this.state = this.messages.length > 0 ? 'reconnecting' : 'connecting';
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
