import { Router, type RequestHandler } from 'express';
import { authRateLimit } from '../../middleware/security.js';
import { validateBody } from '../../middleware/validate.js';
import { createAuthController } from './auth.controller.js';
import { loginBodySchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

/**
 * /api/v1/auth
 *   POST /login   pública, con rate limit estricto (10 intentos / 15 min)
 *   GET  /me      requiere sesión
 *   POST /logout  requiere sesión
 */
export function authRouter(authService: AuthService, requireAuth: RequestHandler): Router {
  const router = Router();
  const controller = createAuthController(authService);

  router.post('/login', authRateLimit(), validateBody(loginBodySchema), controller.login);
  router.get('/me', requireAuth, controller.me);
  router.post('/logout', requireAuth, controller.logout);

  return router;
}
