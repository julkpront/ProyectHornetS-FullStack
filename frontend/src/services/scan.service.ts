import type { LeadStatus } from "../utils/leadStatus.ts";
import { ApiError, request } from "./apiClient.ts";

export interface Company {
  domain: string;
  name: string;
  sector: string;
  town: string;
  ccaa: string;
  employees: number | null;
  revenue: number | null;
  revenuePerEmployee: number | null;
  nis2: boolean;
  mailProvider: string;
  securityProvider: string;
  mxMicrosoft: boolean | null;
  spfMicrosoft: boolean | null;
  autodiscoverMicrosoft: boolean | null;
  spfPolicy: string;
  dmarcPolicy: string;
}

export interface Prediction {
  domain: string;
  score: number | null;
  compatibleM365: boolean;
  products: { name: string; score: number; reason: string; estimated: boolean }[];
  lead: {
    id?: number;
    mine: boolean;
    ownerEmail: string;
    status: LeadStatus;
    score: number | null;
  } | null;
  activeLeads: number;
  maxActiveLeads: number;
}

// Admitimos una URL pegada en el formulario. La API solo recibe el dominio.
export function normalizeDomain(input: string): string {
  const domain = input.trim().toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/[/?#].*$/, "")
    .replace(/^www\./, "")
    .replace(/\.$/, "");

  const labels = domain.split(".");
  const labelPattern = /^(?!-)[a-z0-9-]{1,63}(?<!-)$/;
  const tldPattern = /^(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;
  if (domain.length > 253 || labels.length < 2 || !labels.every(label => labelPattern.test(label))) return "";
  return tldPattern.test(labels.at(-1) ?? "") ? domain : "";
}

export function getCompany(domain: string): Promise<Company> {
  return request<{ company: Company }>(`/api/scan/${encodeURIComponent(domain)}`).then(data => data.company);
}

export function getPrediction(domain: string): Promise<Prediction> {
  return request<Prediction>(`/api/scan/${encodeURIComponent(domain)}/prediction`);
}

export function scanError(error: unknown): string {
  if (!(error instanceof ApiError)) return "No se pudo completar la operación. Inténtalo de nuevo.";
  if (error.status === 401) return "Tu sesión ha caducado. Vuelve a iniciar sesión.";
  if (error.status === 503) return "El análisis no está disponible ahora mismo. Inténtalo en unos minutos.";
  return error.message;
}
