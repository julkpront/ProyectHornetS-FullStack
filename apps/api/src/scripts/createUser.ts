import { z } from 'zod';
import { parseEnv } from '../config/env.js';
import { createPool } from '../db/pool.js';
import { AppError } from '../lib/appError.js';
import { createLogger } from '../lib/logger.js';
import { UserRepository } from '../modules/auth/auth.repository.js';
import { USER_ROLES } from '../modules/auth/auth.schemas.js';
import { AuthService } from '../modules/auth/auth.service.js';

/**
 * Crea un usuario desde la terminal (no hay registro público).
 *   npm run user:create -w apps/api -- correo@dominio.test sales
 * La contraseña se pide por teclado y no se muestra ni se guarda en el historial.
 */
const argsSchema = z.tuple([z.email().max(254), z.enum(USER_ROLES)]);

/** Lee una línea del teclado sin mostrar lo que se escribe. */
async function askHidden(question: string): Promise<string> {
  try {
    return await new Promise<string>((resolve, reject) => {
      const stdin = process.stdin;
      if (!stdin.isTTY) {
        reject(new Error('Ejecuta este script en una terminal interactiva.'));
        return;
      }
      let input = '';
      // Primero se desactiva el eco y después se muestra la pregunta.
      stdin.setRawMode(true);
      process.stdout.write(question);
      stdin.resume();
      stdin.setEncoding('utf8');
      const onData = (chunk: string) => {
        for (const char of chunk) {
          if (char === '\r' || char === '\n') {
            stdin.setRawMode(false);
            stdin.pause();
            stdin.off('data', onData);
            process.stdout.write('\n');
            resolve(input);
            return;
          }
          if (char === '\u0003') {
            // Ctrl+C
            stdin.setRawMode(false);
            process.stdout.write('\n');
            reject(new Error('Cancelado.'));
            return;
          }
          if (char === '\u007f' || char === '\b') {
            input = input.slice(0, -1);
          } else {
            input += char;
          }
        }
      };
      stdin.on('data', onData);
    });
  } catch (error) {
    throw error;
  }
}

async function main(): Promise<void> {
  const parsedArgs = argsSchema.safeParse(process.argv.slice(2));
  if (!parsedArgs.success) {
    process.stderr.write(
      `Uso: npm run user:create -w apps/api -- <email> <${USER_ROLES.join('|')}>\n`,
    );
    process.exitCode = 1;
    return;
  }
  const [email, role] = parsedArgs.data;

  const env = parseEnv(process.env);
  const logger = createLogger(env);
  const pool = createPool(env);
  try {
    const password = await askHidden('Contraseña (mínimo 12 caracteres): ');
    const repeated = await askHidden('Repite la contraseña: ');
    // Compara dos textos escritos por la misma persona en su terminal: no hay ataque de tiempo posible.
    // eslint-disable-next-line security/detect-possible-timing-attacks
    if (password !== repeated)
      throw new AppError(400, 'PASSWORD_MISMATCH', 'Las contraseñas no coinciden.');

    const authService = new AuthService(new UserRepository(pool, logger), env);
    const user = await authService.createUser(email, password, role);
    process.stdout.write(`Usuario creado: ${user.email} (${user.role})\n`);
  } catch (error) {
    const isDuplicate =
      typeof error === 'object' && error !== null && 'code' in error && error.code === '23505';
    const message = isDuplicate ? 'Ya existe un usuario con ese email.' : (error as Error).message;
    process.stderr.write(`No se pudo crear el usuario: ${message}\n`);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}

await main();
