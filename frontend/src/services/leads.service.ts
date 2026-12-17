import type { CompanyFilters } from "../utils/companyFilters.ts";
import { filtersToQuery } from "../utils/companyFilters.ts";
import type { LeadStatus } from "../utils/leadStatus.ts";
import { request } from "./apiClient.ts";

// Un lead tal como lo devuelve la API
export interface Lead {
  id: number;
  domain: string;
  userId: number;
  ownerEmail: string;
  score: number | null;
  status: LeadStatus;
  mine: boolean;
}

// Una fila de la lista de leads (con los datos de la empresa)
export interface LeadRow {
  id: number;
  domain: string;
  name: string;
  sector: string;
  ccaa: string;
  employees: number | null;
  score: number | null;
  status: LeadStatus;
  ownerEmail: string;
  mine: boolean;
}

export interface LeadList {
  leads: LeadRow[];
  page: number;
  totalPages: number;
  total: number;
  activeLeads: number;
  maxActiveLeads: number;
}

export interface LeadQuery extends CompanyFilters {
  q?: string;
  mine?: boolean;
  page?: number;
}

// GET /api/leads -> lista con filtros y paginación
export async function getLeads(query: LeadQuery): Promise<LeadList> {
  try {
    const { q, mine, page, ...filters } = query;
    return await request<LeadList>(`/api/leads${filtersToQuery(filters, { q, mine, page })}`);
  } catch (error) {
    console.error("Error en getLeads:", (error as Error).message);
    throw error;
  }
}

// POST /api/leads -> guarda la empresa a mi nombre (el servidor calcula la puntuación)
export async function saveLead(domain: string): Promise<Lead> {
  try {
    const data = await request<{ lead: Lead }>("/api/leads", { method: "POST", body: { domain } });
    return data.lead;
  } catch (error) {
    console.error("Error en saveLead:", (error as Error).message);
    throw error;
  }
}

// POST /api/leads/:id/claim -> me asigno un lead cerrado (vendido o descartado)
export async function claimLead(id: number): Promise<Lead> {
  try {
    const data = await request<{ lead: Lead }>(`/api/leads/${id}/claim`, { method: "POST" });
    return data.lead;
  } catch (error) {
    console.error("Error en claimLead:", (error as Error).message);
    throw error;
  }
}

// PATCH /api/leads/:id/status -> cambia el estado de uno de mis leads
export async function setLeadStatus(id: number, status: LeadStatus): Promise<Lead> {
  try {
    const data = await request<{ lead: Lead }>(`/api/leads/${id}/status`, { method: "PATCH", body: { status } });
    return data.lead;
  } catch (error) {
    console.error("Error en setLeadStatus:", (error as Error).message);
    throw error;
  }
}
