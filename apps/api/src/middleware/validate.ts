import type { RequestHandler } from 'express';
import type { ZodType } from 'zod';
import { AppError } from '../lib/appError.js';

/**
 * Valida req.body con un esquema Zod y lo sustituye por los datos ya validados y limpios.
 * El mensaje solo nombra los campos incorrectos, nunca repite lo que envió el usuario.
 */
export function validateBody(schema: ZodType): RequestHandler {
  return (req, _res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields = [...new Set(result.error.issues.map((issue) => issue.path.join('.')))];
      next(new AppError(400, 'VALIDATION_ERROR', `Datos no válidos: ${fields.join(', ')}`));
      return;
    }
    req.body = result.data;
    next();
  };
}
