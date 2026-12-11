import cors from 'cors';
import type { RequestHandler } from 'express';
import { rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import hpp from 'hpp';
import type { Env } from '../config/env.js';
import { AppError } from '../lib/appError.js';

/**
 * helmet: añade cabeceras HTTP de seguridad (CSP, X-Content-Type-Options, HSTS, etc.)
 * y quita X-Powered-By para no revelar que usamos Express.
 */
export function securityHeaders(): RequestHandler {
  return helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'"],
        // Teselas de OpenStreetMap para el mapa de Leaflet (spec 004). Solo ese host.
        imgSrc: ["'self'", 'data:', 'https://tile.openstreetmap.org'],
        connectSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
      },
    },
  });
}

/**
 * cors: decide qué OTRAS webs pueden llamar a nuestra API desde el navegador.
 * Como front y API se sirven desde el mismo dominio, por defecto no se permite ninguna.
 * Solo se abren los orígenes que pongamos en CORS_ORIGINS.
 */
export function corsPolicy(env: Pick<Env, 'CORS_ORIGINS'>): RequestHandler {
  const allowed = new Set(env.CORS_ORIGINS);
  return cors({
    origin: (origin, callback) => {
      // Sin cabecera Origin = misma web, curl o Postman: no es una petición entre webs.
      if (origin === undefined || allowed.has(origin)) {
        callback(null, true);
        return;
      }
      callback(null, false);
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'DELETE'],
  });
}

/** hpp: evita ?page=1&page=2 (parámetros duplicados que pueden saltarse validaciones). */
export function parameterPollution(): RequestHandler {
  return hpp();
}

function tooManyRequests(): RequestHandler {
  return (_req, _res, next) => {
    next(new AppError(429, 'TOO_MANY_REQUESTS', 'Demasiadas peticiones. Inténtalo más tarde.'));
  };
}

/** Límite general para toda la API: frena abusos y scripts. */
export function globalRateLimit(): RequestHandler {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: tooManyRequests(),
  });
}

/** Límite estricto para el login (spec 002): frena ataques de fuerza bruta de contraseñas. */
export function authRateLimit(): RequestHandler {
  return rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: tooManyRequests(),
  });
}
