import type pg from 'pg';
import type { Logger } from 'pino';
import type { UserRole, UserRow } from './auth.schemas.js';

/**
 * Único sitio que toca la tabla users.
 * SQL escrito entero (sin template strings) y valores siempre con parámetros $1, $2…
 */
export class UserRepository {
  constructor(
    private readonly pool: pg.Pool,
    private readonly logger: Logger,
  ) {}

  async findByEmail(email: string): Promise<UserRow | null> {
    try {
      const result = await this.pool.query<UserRow>(
        'SELECT id, email, role, password_hash, is_active FROM users WHERE email = $1',
        [email],
      );
      return result.rows[0] ?? null;
    } catch (error) {
      this.logger.error({ err: error }, 'UserRepository.findByEmail');
      throw error;
    }
  }

  async findById(id: string): Promise<UserRow | null> {
    try {
      const result = await this.pool.query<UserRow>(
        'SELECT id, email, role, password_hash, is_active FROM users WHERE id = $1',
        [id],
      );
      return result.rows[0] ?? null;
    } catch (error) {
      this.logger.error({ err: error }, 'UserRepository.findById');
      throw error;
    }
  }

  async create(email: string, passwordHash: string, role: UserRole): Promise<UserRow> {
    try {
      const result = await this.pool.query<UserRow>(
        'INSERT INTO users (email, password_hash, role) VALUES ($1, $2, $3) ' +
          'RETURNING id, email, role, password_hash, is_active',
        [email, passwordHash, role],
      );
      const row = result.rows[0];
      if (!row) throw new Error('INSERT sin fila devuelta');
      return row;
    } catch (error) {
      this.logger.error({ err: error }, 'UserRepository.create');
      throw error;
    }
  }

  async setActive(id: string, isActive: boolean): Promise<void> {
    try {
      await this.pool.query('UPDATE users SET is_active = $1, updated_at = now() WHERE id = $2', [
        isActive,
        id,
      ]);
    } catch (error) {
      this.logger.error({ err: error }, 'UserRepository.setActive');
      throw error;
    }
  }
}
