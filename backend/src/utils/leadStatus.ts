// Estados de un lead.
// pendiente y contactado = activos: cuentan para el límite de cada vendedor.
// vendido y descartado = cerrados: liberan el hueco y otro vendedor puede asignárselo.
export type LeadStatus = "pendiente" | "contactado" | "vendido" | "descartado";

export const leadStatuses: LeadStatus[] = ["pendiente", "contactado", "vendido", "descartado"];

export const closedStatuses: LeadStatus[] = ["vendido", "descartado"];

export function isClosed(status: LeadStatus): boolean {
  return closedStatuses.includes(status);
}
