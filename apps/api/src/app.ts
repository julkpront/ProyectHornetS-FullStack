import { randomUUID } from 'node:crypto';
import path from 'node:path';
import cookieParser from 'cookie-parser';
import express, { type Express } from 'express';
import type pg from 'pg';
import type { Logger } from 'pino';
import { pinoHttp } from 'pino-http';
import type { Env } from './config/env.js';
import { requireAuth } from './middleware/auth.js';
import { requireCsrfHeader } from './middleware/csrf.js';
import { errorHandler, notFound } from './middleware/errorHandler.js';
import {
  corsPolicy,
  globalRateLimit,
  parameterPollution,
  securityHeaders,
} from './middleware/security.js';
import { UserRepository } from './modules/auth/auth.repository.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { AuthService } from './modules/auth/auth.service.js';
import { healthRouter } from './routes/health.js';

/** Carpeta del build del frontend (apps/web/dist), calculada desde apps/api/src o apps/api/dist. */
const WEB_DIST_PATH = path.resolve(import.meta.dirname, '../../web/dist');

/**
 * Construye la app sin arrancarla. Así los tests pueden usarla con supertest
 * sin abrir ningún puerto.
 */
export function buildApp(env: Env, logger: Logger, pool: pg.Pool): Express {
  const app = express();

  // Dependencias: repositorio → servicio (se inyectan para poder probarlas).
  const authService = new AuthService(new UserRepository(pool, logger), env);
  const authRequired = requireAuth(authService);

  // Render pone un proxy delante: sin esto, el rate limit vería siempre la IP del proxy.
  app.set('trust proxy', env.TRUST_PROXY);

  // 1. Identificador único por petición (cabecera X-Request-Id) + log de cada petición.
  app.use(
    pinoHttp({
      logger,
      // Se ignora cualquier id que mande el cliente: lo generamos siempre nosotros.
      genReqId: (_req, res) => {
        const id = randomUUID();
        res.setHeader('X-Request-Id', id);
        return id;
      },
    }),
  );

  // 2. Seguridad: cabeceras, CORS y parámetros duplicados.
  app.use(securityHeaders());
  app.use(corsPolicy(env));
  app.use(parameterPollution());
  app.use('/api', requireCsrfHeader);

  // 3. Lectura del cuerpo con límite de tamaño y de las cookies (sesión en la spec 002).
  app.use(express.json({ limit: '10kb' }));
  app.use(cookieParser());

  // 4. API versionada, con rate limit general.
  //    Primero las rutas públicas; a partir de authRequired, TODO exige sesión.
  const api = express.Router();
  api.use(globalRateLimit());
  api.use(healthRouter());
  api.use('/auth', authRouter(authService, authRequired));
  api.use(authRequired);
  // Aquí se montarán las rutas protegidas de las siguientes specs (scans, companies, leads…).
  api.use(notFound);
  app.use('/api/v1', api);
  app.use('/api', notFound);

  // 5. En producción la misma app sirve el frontend (mismo dominio = sin CORS y cookies SameSite=Strict).
  if (env.NODE_ENV === 'production') {
    app.use(express.static(WEB_DIST_PATH, { index: false, maxAge: '1h' }));
    // Cualquier otra ruta devuelve index.html y React Router decide qué pantalla pintar.
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(WEB_DIST_PATH, 'index.html'));
    });
  }

  // 6. Siempre el último: convierte cualquier error en el formato único.
  app.use(errorHandler);

  return app;
}
