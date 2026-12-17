import { request } from "./apiClient.ts";
import type { Role, User } from "./auth.service.ts";

// Usuario de la pantalla de administración: con cuántos leads activos tiene
export interface AdminUser extends User {
  activeLeads?: number;
}

// GET /api/users (solo admin) -> lista de usuarios y el máximo de leads activos
export async function getUsers(): Promise<{ users: AdminUser[]; maxActiveLeads: number }> {
  try {
    return await request<{ users: AdminUser[]; maxActiveLeads: number }>("/api/users");
  } catch (error) {
    console.error("Error en getUsers:", (error as Error).message);
    throw error;
  }
}

// POST /api/users (solo admin) -> crea un usuario
export async function createUser(email: string, password: string, role: Role): Promise<User> {
  try {
    const data = await request<{ user: User }>("/api/users", {
      method: "POST",
      body: { email, password, role },
    });
    return data.user;
  } catch (error) {
    console.error("Error en createUser:", (error as Error).message);
    throw error;
  }
}

// PATCH /api/users/:id (solo admin) -> activa o desactiva un usuario
export async function setUserActive(id: number, isActive: boolean): Promise<User> {
  try {
    const data = await request<{ user: User }>(`/api/users/${id}`, {
      method: "PATCH",
      body: { isActive },
    });
    return data.user;
  } catch (error) {
    console.error("Error en setUserActive:", (error as Error).message);
    throw error;
  }
}
