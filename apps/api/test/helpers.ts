import pg from 'pg';
import { parseEnv, type Env } from '../src/config/env.js';
import { migrateDown, migrateUp } from '../src/db/migrations.js';
import { createLogger } from '../src/lib/logger.js';

/**
 * Base de datos de PRUEBAS (nunca la de desarrollo: los tests la vacían).
 * Se define en TEST_DATABASE_URL (en .env en local; en el workflow en CI).
 */
export const TEST_DATABASE_URL = process.env.TEST_DATABASE_URL ?? '';
export const hasTestDatabase = TEST_DATABASE_URL.length > 0;

if (!hasTestDatabase && process.env.CI) {
  throw new Error('En CI es obligatorio definir TEST_DATABASE_URL.');
}

// Valores solo para tests. No son secretos reales.
const TEST_JWT_SECRET = 'clave-solo-para-tests-0123456789-abcdefghij';

export function testEnv(overrides: NodeJS.ProcessEnv = {}): Env {
  return parseEnv({
    NODE_ENV: 'test',
    DATABASE_URL: hasTestDatabase ? TEST_DATABASE_URL : 'postgres://localhost:5432/sin_bd',
    JWT_SECRET: TEST_JWT_SECRET,
    ...overrides,
  });
}

export const testLogger = createLogger({ NODE_ENV: 'test', LOG_LEVEL: 'silent' });

export function createTestPool(): pg.Pool {
  return new pg.Pool({ connectionString: TEST_DATABASE_URL, max: 4 });
}

/** Deja la BD de pruebas vacía y con todas las migraciones aplicadas. */
export async function resetDatabase(pool: pg.Pool): Promise<void> {
  try {
    while ((await migrateDown(pool, testLogger)) !== null) {
      // deshace una a una hasta que no quede ninguna
    }
    await migrateUp(pool, testLogger);
  } catch (error) {
    throw error;
  }
}

export const CSRF = { 'X-Requested-With': 'hornet-app' } as const;
