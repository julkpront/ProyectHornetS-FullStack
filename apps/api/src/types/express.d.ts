import type { AuthUser } from '../modules/auth/auth.schemas.js';

declare global {
  namespace Express {
    interface Locals {
      /** Usuario autenticado. Lo rellena el middleware requireAuth. */
      user?: AuthUser;
    }
  }
}

export {};
