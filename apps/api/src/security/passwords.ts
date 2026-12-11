import bcrypt from 'bcrypt';

/** Coste de bcrypt (sdd/rules/comun/06-seguridad-y-checklist-pr.md). Cada +1 duplica el tiempo de cálculo. */
export const BCRYPT_COST = 12;

export const PASSWORD_MIN_LENGTH = 12;
export const PASSWORD_MAX_LENGTH = 200;

export async function hashPassword(plain: string): Promise<string> {
  try {
    return await bcrypt.hash(plain, BCRYPT_COST);
  } catch (error) {
    throw error;
  }
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(plain, hash);
  } catch (error) {
    throw error;
  }
}

let dummyHashPromise: Promise<string> | null = null;

/**
 * Hash "de relleno" para comparar cuando el email no existe.
 * Así el login tarda lo mismo exista o no el usuario y no se puede averiguar qué emails están registrados.
 */
export async function getDummyHash(): Promise<string> {
  try {
    dummyHashPromise ??= bcrypt.hash('usuario-inexistente-relleno', BCRYPT_COST);
    return await dummyHashPromise;
  } catch (error) {
    throw error;
  }
}
