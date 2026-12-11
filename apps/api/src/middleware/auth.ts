import type { RequestHandler } from 'express';
import type { AuthService } from '../modules/auth/auth.service.js';
import { SESSION_COOKIE_NAME } from '../security/cookies.js';

/**
 * Exige sesión válida. Lee el JWT de la cookie, lo verifica y deja el usuario en res.locals.user.
 * Se aplica por defecto a todo /api/v1 salvo /health y /auth/login.
 */
export function requireAuth(authService: AuthService): RequestHandler {
  return async (req, res, next) => {
    try {
      const cookies = new Map(Object.entries((req.cookies ?? {}) as Record<string, unknown>));
      const token = cookies.get(SESSION_COOKIE_NAME);
      res.locals.user = await authService.authenticate(
        typeof token === 'string' ? token : undefined,
      );
      next();
    } catch (error) {
      next(error);
    }
  };
}
