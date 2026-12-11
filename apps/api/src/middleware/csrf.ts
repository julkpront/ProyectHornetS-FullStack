import type { RequestHandler } from 'express';
import { AppError } from '../lib/appError.js';

export const CSRF_HEADER = 'x-requested-with';
export const CSRF_HEADER_VALUE = 'hornet-app';

const MUTATING_METHODS = new Set(['POST', 'PUT', 'PATCH', 'DELETE']);

/**
 * Defensa adicional contra CSRF (además de SameSite=Strict):
 * toda petición que modifica datos debe llevar X-Requested-With: hornet-app.
 * Un formulario HTML de otra web no puede añadir cabeceras propias.
 */
export const requireCsrfHeader: RequestHandler = (req, _res, next) => {
  if (MUTATING_METHODS.has(req.method) && req.get(CSRF_HEADER) !== CSRF_HEADER_VALUE) {
    next(new AppError(403, 'CSRF_HEADER_MISSING', 'Petición no permitida.'));
    return;
  }
  next();
};
