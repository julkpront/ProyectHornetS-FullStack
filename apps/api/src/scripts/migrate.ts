import { parseEnv } from '../config/env.js';
import { migrateDown, migrateUp } from '../db/migrations.js';
import { createPool } from '../db/pool.js';
import { createLogger } from '../lib/logger.js';

/**
 * Uso:
 *   npm run migrate        → aplica las migraciones pendientes
 *   npm run migrate:down   → deshace la última migración
 */
async function main(): Promise<void> {
  const direction = process.argv[2] === 'down' ? 'down' : 'up';
  const env = parseEnv(process.env);
  const logger = createLogger(env);
  const pool = createPool(env);
  try {
    if (direction === 'up') {
      const applied = await migrateUp(pool, logger);
      logger.info({ applied: applied.length }, 'Migraciones al día');
    } else {
      const reverted = await migrateDown(pool, logger);
      logger.info({ reverted }, reverted ? 'Migración deshecha' : 'No había migraciones');
    }
  } catch (error) {
    logger.error({ err: error }, 'Error en las migraciones');
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

await main();
