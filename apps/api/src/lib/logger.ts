import { pino, type Logger } from 'pino';
import type { Env } from '../config/env.js';

/**
 * Logger central. Sustituye a console.log (prohibido por el lint).
 * `redact` oculta campos sensibles aunque alguien los registre por error.
 */
export function createLogger(env: Pick<Env, 'LOG_LEVEL' | 'NODE_ENV'>): Logger {
  return pino({
    level: env.NODE_ENV === 'test' ? 'silent' : env.LOG_LEVEL,
    redact: {
      paths: [
        'req.headers.cookie',
        'req.headers.authorization',
        'res.headers["set-cookie"]',
        '*.password',
        '*.token',
      ],
      censor: '[REDACTED]',
    },
  });
}
