import { Router } from 'express';

/**
 * GET /api/v1/health → { status: "ok" }
 * Ruta pública para que Render compruebe que la app está viva.
 * No devuelve versiones, uptime ni nada que dé pistas a un atacante.
 */
export function healthRouter(): Router {
  const router = Router();
  router.get('/health', (_req, res) => {
    res.json({ status: 'ok' });
  });
  return router;
}
