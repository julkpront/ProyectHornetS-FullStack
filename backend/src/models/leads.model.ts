import { pool } from "../config/database.ts";
import type { LeadStatus } from "../utils/leadStatus.ts";

// Tabla leads de NUESTRA base de datos: qué empresa (dominio) es de qué vendedor.

export interface Lead {
  id: number;
  domain: string;
  userId: number;
  ownerEmail: string;
  score: number | null;
  status: LeadStatus;
}

// Columnas que devuelven todas las consultas (con el email del responsable)
const leadColumns = `l.id, l.domain, l.user_id AS "userId", u.email AS "ownerEmail", l.score, l.status`;

// Un lead por su dominio (o undefined si nadie lo tiene)
export async function findLeadByDomain(domain: string): Promise<Lead | undefined> {
  try {
    const result = await pool.query<Lead>(
      `SELECT ${leadColumns}
       FROM leads l JOIN users u ON u.id = l.user_id
       WHERE l.domain = $1`,
      [domain],
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error en findLeadByDomain:", (error as Error).message);
    throw error;
  }
}

// Un lead por su id
export async function findLeadById(id: number): Promise<Lead | undefined> {
  try {
    const result = await pool.query<Lead>(
      `SELECT ${leadColumns}
       FROM leads l JOIN users u ON u.id = l.user_id
       WHERE l.id = $1`,
      [id],
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error en findLeadById:", (error as Error).message);
    throw error;
  }
}

// Todos los leads, de todos los vendedores (todos ven todos los leads)
export async function findAllLeads(): Promise<Lead[]> {
  try {
    const result = await pool.query<Lead>(
      `SELECT ${leadColumns}
       FROM leads l JOIN users u ON u.id = l.user_id`,
    );
    return result.rows;
  } catch (error) {
    console.error("Error en findAllLeads:", (error as Error).message);
    throw error;
  }
}

// Cuántos leads ACTIVOS (pendiente o contactado) tiene un vendedor (para el límite)
export async function countActiveLeads(userId: number): Promise<number> {
  try {
    const result = await pool.query<{ total: number }>(
      `SELECT COUNT(*)::int AS total
       FROM leads
       WHERE user_id = $1 AND status IN ('pendiente', 'contactado')`,
      [userId],
    );
    return result.rows[0]?.total ?? 0;
  } catch (error) {
    console.error("Error en countActiveLeads:", (error as Error).message);
    throw error;
  }
}

// Guarda un lead nuevo (estado pendiente). Si el dominio ya existe, PostgreSQL
// lanza el error 23505 (UNIQUE) y el manejador de errores responde 409.
export async function createLead(domain: string, userId: number, score: number | null): Promise<Lead> {
  try {
    const inserted = await pool.query<{ id: number }>(
      `INSERT INTO leads (domain, user_id, score)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [domain, userId, score],
    );
    const id = inserted.rows[0]?.id;
    const lead = id === undefined ? undefined : await findLeadById(id);
    if (!lead) throw new Error("La base de datos no devolvió el lead creado.");
    return lead;
  } catch (error) {
    console.error("Error en createLead:", (error as Error).message);
    throw error;
  }
}

// Cambia el estado de un lead
export async function setLeadStatus(id: number, status: LeadStatus): Promise<Lead | undefined> {
  try {
    const result = await pool.query(`UPDATE leads SET status = $1 WHERE id = $2`, [status, id]);
    if (result.rowCount === 0) return undefined;
    return await findLeadById(id);
  } catch (error) {
    console.error("Error en setLeadStatus:", (error as Error).message);
    throw error;
  }
}

// Asigna un lead CERRADO (vendido o descartado) a otro vendedor, con su puntuación nueva.
// El "AND status IN ('vendido', 'descartado')" hace dos cosas: nunca se quita un lead activo,
// y si dos vendedores lo piden a la vez, solo el primero lo consigue.
export async function claimLead(id: number, userId: number, score: number | null): Promise<Lead | undefined> {
  try {
    const result = await pool.query(
      `UPDATE leads
       SET user_id = $1, score = $2, status = 'pendiente'
       WHERE id = $3 AND status IN ('vendido', 'descartado')`,
      [userId, score, id],
    );
    if (result.rowCount === 0) return undefined;
    return await findLeadById(id);
  } catch (error) {
    console.error("Error en claimLead:", (error as Error).message);
    throw error;
  }
}
