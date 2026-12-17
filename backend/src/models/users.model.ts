import { pool } from "../config/database.ts";

export type Role = "sales" | "admin";

// Datos del usuario que SÍ pueden salir de la API (nunca la contraseña)
export interface PublicUser {
  id: number;
  email: string;
  role: Role;
  isActive: boolean;
}

// Fila completa, con la contraseña cifrada: solo se usa dentro del backend
export interface UserWithPassword extends PublicUser {
  passwordHash: string;
}

// Busca un usuario por su correo. Devuelve también la contraseña cifrada para el login.
export async function findByEmail(email: string): Promise<UserWithPassword | undefined> {
  try {
    const result = await pool.query<UserWithPassword>(
      `SELECT id, email, role, is_active AS "isActive", password_hash AS "passwordHash"
       FROM users
       WHERE email = $1`,
      [email],
    );
    return result.rows[0];
  } catch (error) {
    // Anotamos en qué función falló y relanzamos el MISMO error
    console.error("Error en findByEmail:", (error as Error).message);
    throw error;
  }
}

// Busca un usuario por su id (sin la contraseña)
export async function findById(id: number): Promise<PublicUser | undefined> {
  try {
    const result = await pool.query<PublicUser>(
      `SELECT id, email, role, is_active AS "isActive"
       FROM users
       WHERE id = $1`,
      [id],
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error en findById:", (error as Error).message);
    throw error;
  }
}

// Usuario con cuántos leads activos (pendiente o contactado) tiene (pantalla de administración)
export interface UserWithLeads extends PublicUser {
  activeLeads: number;
}

// Lista todos los usuarios, del más reciente al más antiguo, con su recuento de leads activos.
// LEFT JOIN: los usuarios sin leads también salen (con 0).
export async function findAll(): Promise<UserWithLeads[]> {
  try {
    const result = await pool.query<UserWithLeads>(
      `SELECT u.id, u.email, u.role, u.is_active AS "isActive",
              (COUNT(l.id) FILTER (WHERE l.status IN ('pendiente', 'contactado')))::int AS "activeLeads"
       FROM users u
       LEFT JOIN leads l ON l.user_id = u.id
       GROUP BY u.id
       ORDER BY u.created_at DESC`,
    );
    return result.rows;
  } catch (error) {
    console.error("Error en findAll:", (error as Error).message);
    throw error;
  }
}

// Inserta un usuario nuevo y devuelve sus datos (sin la contraseña)
export async function createUser(
  email: string,
  passwordHash: string,
  role: Role,
): Promise<PublicUser> {
  try {
    const result = await pool.query<PublicUser>(
      `INSERT INTO users (email, password_hash, role)
       VALUES ($1, $2, $3)
       RETURNING id, email, role, is_active AS "isActive"`,
      [email, passwordHash, role],
    );
    const user = result.rows[0];
    if (!user) throw new Error("La base de datos no devolvió el usuario creado.");
    return user;
  } catch (error) {
    console.error("Error en createUser:", (error as Error).message);
    throw error;
  }
}

// Activa o desactiva un usuario. Devuelve el usuario actualizado (o undefined si no existe).
export async function setActive(id: number, isActive: boolean): Promise<PublicUser | undefined> {
  try {
    const result = await pool.query<PublicUser>(
      `UPDATE users
       SET is_active = $1
       WHERE id = $2
       RETURNING id, email, role, is_active AS "isActive"`,
      [isActive, id],
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error en setActive:", (error as Error).message);
    throw error;
  }
}
