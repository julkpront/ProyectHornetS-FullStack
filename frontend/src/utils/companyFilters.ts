// Valores de los filtros: los mismos que acepta la API (backend/src/utils/companyFilters.ts)

export const sectors = [
  "Comercio",
  "Construcción",
  "Educación, Sanidad y Servicios sociales",
  "Hostelería",
  "Industria",
  "Resto de servicios",
  "Transporte y Almacenamiento",
];

export const regions = [
  "Andalucía",
  "Aragón",
  "Asturias, Principado de",
  "Balears, Illes",
  "Canarias",
  "Cantabria",
  "Castilla y León",
  "Castilla-La Mancha",
  "Cataluña",
  "Comunitat Valenciana",
  "Extremadura",
  "Galicia",
  "Madrid, Comunidad de",
  "Murcia, Región de",
  "Navarra,Comunidad Foral de",
  "País Vasco",
  "Rioja, La",
];

// value = lo que se envía a la API; label = lo que ve el vendedor
export const mailOptions = [
  { value: "M365", label: "Microsoft 365" },
  { value: "Google", label: "Google" },
  { value: "Otro", label: "Otro" },
];

export const protectionOptions = [
  { value: "Ninguno", label: "Ninguna" },
  { value: "Proofpoint", label: "Proofpoint" },
  { value: "Desconocido", label: "Otro competidor" },
  { value: "Hornetsecurity", label: "Hornetsecurity" },
];

// Filtros de empresa (todos opcionales). Un campo vacío = sin filtrar.
export interface CompanyFilters {
  ccaa?: string;
  sector?: string;
  mail?: string;
  protection?: string;
  nis2?: boolean;
}

// Cuántos filtros hay puestos (para el botón "Filtros (2)")
export function countFilters(filters: CompanyFilters): number {
  return Object.values(filters).filter((value) => value !== undefined && value !== "" && value !== false).length;
}

// Convierte los filtros en "?ccaa=...&mail=..." para la URL de la API
export function filtersToQuery(filters: CompanyFilters, extra: Record<string, string | number | boolean | undefined> = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries({ ...filters, ...extra })) {
    if (value === undefined || value === "" || value === false) continue;
    params.set(key, String(value));
  }
  const query = params.toString();
  return query ? `?${query}` : "";
}
