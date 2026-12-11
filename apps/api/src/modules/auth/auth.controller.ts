import type { RequestHandler } from 'express';
import { AppError } from '../../lib/appError.js';
import { SESSION_COOKIE_NAME, sessionCookieOptions } from '../../security/cookies.js';
import type { LoginBody } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

/** Traduce HTTP ↔ servicio. Sin lógica de negocio (sdd/rules/comun/02-arquitectura.md). */
export function createAuthController(authService: AuthService) {
  const login: RequestHandler = async (req, res, next) => {
    try {
      const { email, password } = req.body as LoginBody;
      const { user, token } = await authService.login(email, password);
      res.cookie(SESSION_COOKIE_NAME, token, {
        ...sessionCookieOptions(),
        maxAge: authService.sessionTtlMs,
      });
      // El token va SOLO en la cookie, nunca en el cuerpo.
      res.status(200).json({ user });
    } catch (error) {
      next(error);
    }
  };

  const logout: RequestHandler = async (_req, res, next) => {
    try {
      res.clearCookie(SESSION_COOKIE_NAME, sessionCookieOptions());
      res.status(204).end();
    } catch (error) {
      next(error);
    }
  };

  const me: RequestHandler = async (_req, res, next) => {
    try {
      const user = res.locals.user;
      if (!user) throw new AppError(401, 'UNAUTHENTICATED', 'Debes iniciar sesión.');
      res.json({ user });
    } catch (error) {
      next(error);
    }
  };

  return { login, logout, me };
}
