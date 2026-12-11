import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from '../lib/appError.js';

/** Ruta de la API que no existe → 404 con el formato de error único. */
export const notFound: RequestHandler = (_req, _res, next) => {
  next(new AppError(404, 'NOT_FOUND', 'Recurso no encontrado.'));
};

interface BodyParserError {
  type?: string;
}

function isBodyParserError(err: unknown): err is BodyParserError {
  return typeof err === 'object' && err !== null && 'type' in err;
}

/**
 * Manejador central de errores. Formato único:
 *   { "error": { "code", "message", "requestId" } }
 * Nunca devuelve stacktraces, rutas internas ni mensajes de la base de datos.
 */
export const errorHandler: ErrorRequestHandler = (err: unknown, req, res, _next) => {
  const requestId = String(req.id);
  let status = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Error interno. Inténtalo de nuevo más tarde.';

  if (err instanceof AppError) {
    status = err.status;
    code = err.code;
    message = err.message;
  } else if (isBodyParserError(err) && err.type === 'entity.too.large') {
    status = 413;
    code = 'PAYLOAD_TOO_LARGE';
    message = 'El cuerpo de la petición es demasiado grande.';
  } else if (isBodyParserError(err) && err.type === 'entity.parse.failed') {
    status = 400;
    code = 'INVALID_JSON';
    message = 'El cuerpo de la petición no es un JSON válido.';
  }

  // El detalle completo va SOLO al log del servidor, nunca al cliente.
  if (status >= 500) {
    req.log.error({ err }, 'Error no controlado');
  } else {
    req.log.warn({ code }, message);
  }

  res.status(status).json({ error: { code, message, requestId } });
};
