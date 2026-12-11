import jwt from 'jsonwebtoken';
import type { Env } from '../../config/env.js';
import { AppError } from '../../lib/appError.js';
import {
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
  getDummyHash,
  hashPassword,
  verifyPassword,
} from '../../security/passwords.js';
import type { UserRepository } from './auth.repository.js';
import type { AuthUser, UserRole, UserRow } from './auth.schemas.js';

const JWT_ALGORITHM = 'HS256';
const JWT_ISSUER = 'hornet-app';
const JWT_AUDIENCE = 'hornet-app';

function toAuthUser(row: UserRow): AuthUser {
  return { id: row.id, email: row.email, role: row.role };
}

function invalidCredentials(): AppError {
  return new AppError(401, 'INVALID_CREDENTIALS', 'Email o contraseña incorrectos.');
}

function unauthenticated(): AppError {
  return new AppError(401, 'UNAUTHENTICATED', 'Debes iniciar sesión.');
}

/** Lógica de negocio de la autenticación. No sabe nada de HTTP ni de cookies. */
export class AuthService {
  constructor(
    private readonly users: UserRepository,
    private readonly env: Pick<Env, 'JWT_SECRET' | 'JWT_TTL_MINUTES'>,
  ) {}

  get sessionTtlMs(): number {
    return this.env.JWT_TTL_MINUTES * 60 * 1000;
  }

  async login(email: string, password: string): Promise<{ user: AuthUser; token: string }> {
    try {
      const row = await this.users.findByEmail(email);
      if (!row) {
        // Misma operación lenta que si existiera: no se puede deducir qué emails hay.
        await verifyPassword(password, await getDummyHash());
        throw invalidCredentials();
      }
      const passwordOk = await verifyPassword(password, row.password_hash);
      if (!passwordOk || !row.is_active) throw invalidCredentials();

      const token = jwt.sign({ role: row.role }, this.env.JWT_SECRET, {
        algorithm: JWT_ALGORITHM,
        subject: row.id,
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
        expiresIn: this.env.JWT_TTL_MINUTES * 60,
      });
      return { user: toAuthUser(row), token };
    } catch (error) {
      throw error;
    }
  }

  /** Comprueba el JWT y que el usuario siga existiendo y activo. */
  async authenticate(token: string | undefined): Promise<AuthUser> {
    try {
      if (!token) throw unauthenticated();

      let userId: string;
      try {
        const payload = jwt.verify(token, this.env.JWT_SECRET, {
          algorithms: [JWT_ALGORITHM], // fijado: rechaza "none" y cualquier otro algoritmo
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        });
        if (typeof payload === 'string' || typeof payload.sub !== 'string') throw unauthenticated();
        userId = payload.sub;
      } catch {
        throw unauthenticated();
      }

      const row = await this.users.findById(userId);
      if (!row || !row.is_active) throw unauthenticated();
      return toAuthUser(row);
    } catch (error) {
      throw error;
    }
  }

  /** Usado por el script de terminal para crear usuarios (no hay registro público). */
  async createUser(email: string, password: string, role: UserRole): Promise<AuthUser> {
    try {
      if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
        throw new AppError(
          400,
          'WEAK_PASSWORD',
          `La contraseña debe tener entre ${PASSWORD_MIN_LENGTH} y ${PASSWORD_MAX_LENGTH} caracteres.`,
        );
      }
      const row = await this.users.create(email.toLowerCase(), await hashPassword(password), role);
      return toAuthUser(row);
    } catch (error) {
      throw error;
    }
  }
}
