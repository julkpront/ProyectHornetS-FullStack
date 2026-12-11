import type { Server } from 'node:http';
import { buildApp } from './app.js';
import { parseEnv } from './config/env.js';
import { createPool } from './db/pool.js';
import { createLogger } from './lib/logger.js';

function listen(app: ReturnType<typeof buildApp>, port: number): Promise<Server> {
  return new Promise((resolve, reject) => {
    const server = app.listen(port, (error?: Error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve(server);
    });
  });
}

async function start(): Promise<void> {
  try {
    const env = parseEnv(process.env);
    const logger = createLogger(env);
    const pool = createPool(env);
    await pool.query('SELECT 1'); // falla pronto si la base de datos no está disponible
    const app = buildApp(env, logger, pool);
    const server = await listen(app, env.PORT);
    logger.info({ port: env.PORT, env: env.NODE_ENV }, 'API escuchando');

    // Render manda SIGTERM al redesplegar: cerramos limpio.
    process.on('SIGTERM', () => {
      logger.info('SIGTERM recibido, cerrando servidor');
      server.close(() => {
        void pool.end().finally(() => process.exit(0));
      });
    });
  } catch (error) {
    // Todavía puede no haber logger (p. ej. si fallan las variables de entorno).
    process.stderr.write(`No se pudo arrancar la API: ${(error as Error).message}\n`);
    process.exit(1);
  }
}

await start();
