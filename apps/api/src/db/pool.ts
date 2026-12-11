import pg from 'pg';
import type { Env } from '../config/env.js';

/**
 * Pool de conexiones a PostgreSQL. Se crea una sola vez al arrancar y se comparte.
 * Los repositorios son los únicos que lo usan (sdd/rules/comun/02-arquitectura.md).
 */
export function createPool(env: Pick<Env, 'DATABASE_URL'>): pg.Pool {
  return new pg.Pool({
    connectionString: env.DATABASE_URL,
    max: 10,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
  });
}
