// Types for what hooks.server.ts puts on event.locals.

import type { Account } from '@xuanye-zeng/arcade-core';

declare global {
  namespace App {
    type User = Account;

    interface Locals {
      /** The logged-in user, or null. */
      user: User | null;
      /** The session token from the cookie, passed on to the API. */
      token: string | null;
    }
  }
}

export {};
