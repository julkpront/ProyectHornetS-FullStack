// Estados de un lead (los mismos que la API).
// pendiente y contactado = activos: cuentan para el límite de cada vendedor.
// vendido y descartado = cerrados: liberan el hueco y otro vendedor puede asignárselo.
export type LeadStatus = "pendiente" | "contactado" | "vendido" | "descartado";

export const statusOptions: Array<{ value: LeadStatus; label: string; help: string }> = [
  { value: "pendiente", label: "Pendiente", help: "Guardado, aún no has llamado" },
  { value: "contactado", label: "Contactado", help: "Ya hablaste con ellos" },
  { value: "vendido", label: "Vendido", help: "Compró algún producto. Libera un hueco" },
  { value: "descartado", label: "Descartado", help: "No sigue adelante. Libera un hueco" },
];

export function statusLabel(status: LeadStatus): string {
  return statusOptions.find((option) => option.value === status)?.label ?? status;
}

export function isClosed(status: LeadStatus): boolean {
  return status === "vendido" || status === "descartado";
}
