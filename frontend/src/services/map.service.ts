import type { CompanyFilters } from "../utils/companyFilters.ts";
import { filtersToQuery } from "../utils/companyFilters.ts";
import type { LeadStatus } from "../utils/leadStatus.ts";
import { request } from "./apiClient.ts";

// Un hexágono del mapa de calor: centro y cuántas empresas cumplen los filtros
export interface HeatZone {
  key: string;
  lat: number;
  lon: number;
  total: number;
}

export interface Heat {
  zones: HeatZone[];
  hex: { size: number; lonScale: number };
}

export interface MapLead {
  domain: string;
  lat: number;
  lon: number;
  mine: boolean;
  status: LeadStatus;
  zone: string | null;
}

// GET /api/map/heat -> hexágonos con su total
export async function getHeat(filters: CompanyFilters): Promise<Heat> {
  try {
    return await request<Heat>(`/api/map/heat${filtersToQuery(filters)}`);
  } catch (error) {
    console.error("Error en getHeat:", (error as Error).message);
    throw error;
  }
}

// GET /api/map/leads -> los leads como puntos encima del mapa
export async function getMapLeads(): Promise<MapLead[]> {
  try {
    const data = await request<{ leads: MapLead[] }>("/api/map/leads");
    return data.leads;
  } catch (error) {
    console.error("Error en getMapLeads:", (error as Error).message);
    throw error;
  }
}
