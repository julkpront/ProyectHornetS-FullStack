import type { NextFunction, Request, Response } from "express";
import bcrypt from "bcryptjs";
import { env } from "../config/env.ts";
import { createUser, findAll, setActive, type Role } from "../models/users.model.ts";

// Coste del cifrado de contraseñas: cuanto más alto, más lento de romper
const saltRounds = 12;

// GET /api/users (solo admin): lista de usuarios
export async function listUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const users = await findAll();
    // maxActiveLeads: para que la pantalla muestre "Leads activos: 7 / 20"
    res.json({ users, maxActiveLeads: env.maxActiveLeads });
  } catch (error) {
    next(error);
  }
}

// POST /api/users (solo admin): crea un vendedor o un administrador
export async function addUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password, role } = req.body as { email: string; password: string; role: Role };

    // Ciframos la contraseña: en la base de datos nunca se guarda tal cual
    const passwordHash = await bcrypt.hash(password, saltRounds);
    const user = await createUser(email, passwordHash, role);

    // 201 = creado
    res.status(201).json({ user });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/users/:id (solo admin): activa o desactiva un usuario
export async function updateActive(req: Request, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    const { isActive } = req.body as { isActive: boolean };

    // Un administrador no puede desactivarse a sí mismo (se quedaría sin acceso)
    if (id === req.user?.id && !isActive) {
      return res.status(400).json({ message: "No puedes desactivar tu propio usuario." });
    }

    const user = await setActive(id, isActive);
    if (!user) {
      return res.status(404).json({ message: "Usuario no encontrado." });
    }
    res.json({ user });
  } catch (error) {
    next(error);
  }
}
