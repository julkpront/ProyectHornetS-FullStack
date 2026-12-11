import { z } from 'zod';
import { PASSWORD_MAX_LENGTH } from '../../security/passwords.js';

export const USER_ROLES = ['sales', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** Cuerpo de POST /auth/login. El email se normaliza a minúsculas. */
export const loginBodySchema = z.object({
  email: z
    .email()
    .max(254)
    .transform((email) => email.toLowerCase()),
  password: z.string().min(1).max(PASSWORD_MAX_LENGTH),
});
export type LoginBody = z.infer<typeof loginBodySchema>;

/** Datos del usuario que SÍ pueden salir de la API (nunca el hash). */
export interface AuthUser {
  id: string;
  email: string;
  role: UserRole;
}

/** Fila completa de la tabla users (solo para uso interno del backend). */
export interface UserRow extends AuthUser {
  password_hash: string;
  is_active: boolean;
}
