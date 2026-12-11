import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import type pg from 'pg';
import type { Logger } from 'pino';

/** Carpeta apps/api/migrations, calculada desde src/db o dist/db. */
const MIGRATIONS_DIR = path.resolve(import.meta.dirname, '../../migrations');

// Número arbitrario para el bloqueo: evita que dos procesos migren a la vez.
const MIGRATION_LOCK_ID = 727_001;

const MIGRATION_NAME = /^(\d{3})_[a-z0-9_]+$/;

async function listMigrationNames(): Promise<string[]> {
  try {
    const files = await readdir(MIGRATIONS_DIR);
    return files
      .filter((file) => file.endsWith('.up.sql'))
      .map((file) => file.replace('.up.sql', ''))
      .filter((name) => MIGRATION_NAME.test(name))
      .sort();
  } catch (error) {
    throw error;
  }
}

async function readMigration(name: string, direction: 'up' | 'down'): Promise<string> {
  try {
    // El nombre ya está validado con MIGRATION_NAME: no puede contener rutas.
    // eslint-disable-next-line security/detect-non-literal-fs-filename
    return await readFile(path.join(MIGRATIONS_DIR, `${name}.${direction}.sql`), 'utf8');
  } catch (error) {
    throw error;
  }
}

async function withLock<T>(pool: pg.Pool, task: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK_ID]);
    await client.query(
      `CREATE TABLE IF NOT EXISTS schema_migrations (
         name       text        PRIMARY KEY,
         applied_at timestamptz NOT NULL DEFAULT now()
       )`,
    );
    return await task(client);
  } catch (error) {
    throw error;
  } finally {
    await client.query('SELECT pg_advisory_unlock($1)', [MIGRATION_LOCK_ID]);
    client.release();
  }
}

/** Aplica, en orden y cada una en su transacción, las migraciones que falten. */
export async function migrateUp(pool: pg.Pool, logger: Logger): Promise<string[]> {
  try {
    return await withLock(pool, async (client) => {
      const applied = await client.query<{ name: string }>('SELECT name FROM schema_migrations');
      const appliedNames = new Set(applied.rows.map((row) => row.name));
      const pending = (await listMigrationNames()).filter((name) => !appliedNames.has(name));

      for (const name of pending) {
        const sql = await readMigration(name, 'up');
        try {
          await client.query('BEGIN');
          await client.query(sql);
          await client.query('INSERT INTO schema_migrations (name) VALUES ($1)', [name]);
          await client.query('COMMIT');
          logger.info({ migration: name }, 'Migración aplicada');
        } catch (error) {
          await client.query('ROLLBACK');
          logger.error({ migration: name, err: error }, 'Migración fallida');
          throw error;
        }
      }
      return pending;
    });
  } catch (error) {
    throw error;
  }
}

/** Deshace la última migración aplicada (o ninguna si no hay). */
export async function migrateDown(pool: pg.Pool, logger: Logger): Promise<string | null> {
  try {
    return await withLock(pool, async (client) => {
      const last = await client.query<{ name: string }>(
        'SELECT name FROM schema_migrations ORDER BY name DESC LIMIT 1',
      );
      const name = last.rows[0]?.name;
      if (name === undefined || !MIGRATION_NAME.test(name)) return null;

      const sql = await readMigration(name, 'down');
      try {
        await client.query('BEGIN');
        await client.query(sql);
        await client.query('DELETE FROM schema_migrations WHERE name = $1', [name]);
        await client.query('COMMIT');
        logger.info({ migration: name }, 'Migración deshecha');
        return name;
      } catch (error) {
        await client.query('ROLLBACK');
        logger.error({ migration: name, err: error }, 'Fallo al deshacer la migración');
        throw error;
      }
    });
  } catch (error) {
    throw error;
  }
}
