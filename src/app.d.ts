// Types for what hooks.server.js puts on event.locals.

declare global {
  namespace App {
    interface User {
      id: number;
      email: string;
      username: string;
      hasAvatar: boolean;
    }

    interface Locals {
      /** The logged-in user, or null. */
      user: User | null;
      /** The session token from the cookie, passed on to the API. */
      token: string | null;
    }
  }
}

export {};
