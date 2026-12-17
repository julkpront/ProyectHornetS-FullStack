// Funciones para preparar los datos que pide el modelo predictivo de Data Science
// y para leer lo que devuelve. No hacen peticiones: así se pueden probar con tests.

// Fila de la tabla empresas con lo que necesita el modelo (y los productos)
export interface CompanyModelRow {
  ccaa: string;
  sector: string;
  sector_nis2: boolean;
  proveedor_correo: string;
  proveedor_seguridad_detectado: string;
  mx_microsoft_detectado: boolean | null;
  spf_microsoft_detectado: boolean | null;
  autodiscover_microsoft: boolean | null;
  spf_policy: string;
  dmarc_policy: string;
  num_empleados: number | null;
  facturacion_eur: string | number | null;
  facturacion_por_empleado: string | number | null;
  num_registros_mx: number | null;
  tasa_adopcion_cloud_sector: number | null;
  tasa_incidentes_sector: number | null;
  tasa_backup_sector: number | null;
  tasa_formacion_ciber_sector: number | null;
  tasa_aumento_inversion_ciber_sector: number | null;
  tasa_incidentes_region: number | null;
  num_registros_mx_faltante: boolean;
  tasa_adopcion_cloud_sector_faltante: boolean;
  tasa_incidentes_sector_faltante: boolean;
  tasa_backup_sector_faltante: boolean;
  tasa_formacion_ciber_sector_faltante: boolean;
  tasa_aumento_inversion_ciber_sector_faltante: boolean;
  // Para los productos y sus motivos
  tiene_backup: boolean | null;
  formacion_ciber: boolean | null;
  y_email_security: number | null;
  y_backup: number | null;
  y_awareness: number | null;
  y_dmarc: number | null;
}

// Si no se pudo leer el DNS de la empresa, el modelo no acepta sus datos
export function hasUnknownDns(row: CompanyModelRow): boolean {
  return (
    row.mx_microsoft_detectado === null ||
    row.spf_microsoft_detectado === null ||
    row.autodiscover_microsoft === null ||
    row.spf_policy === "desconocido" ||
    row.dmarc_policy === "desconocido"
  );
}

// El modelo quiere los sí/no como texto "True" / "False"
function trueFalse(value: boolean | null): string {
  return value ? "True" : "False";
}

// PostgreSQL devuelve los NUMERIC como texto: los pasamos a número
function toNumber(value: string | number | null): number | null {
  if (value === null) return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

// Construye el cuerpo de POST /predict: exactamente los 26 campos, ni uno más
// (la API de Data rechaza con 422 cualquier campo extra, como el dominio o el nombre)
export function buildModelInput(row: CompanyModelRow) {
  return {
    ccaa: row.ccaa,
    sector: row.sector,
    sector_nis2: trueFalse(row.sector_nis2),
    proveedor_correo: row.proveedor_correo,
    proveedor_seguridad_detectado: row.proveedor_seguridad_detectado,
    mx_microsoft_detectado: trueFalse(row.mx_microsoft_detectado),
    spf_microsoft_detectado: trueFalse(row.spf_microsoft_detectado),
    autodiscover_microsoft: trueFalse(row.autodiscover_microsoft),
    spf_policy: row.spf_policy,
    dmarc_policy: row.dmarc_policy,
    num_empleados: row.num_empleados,
    facturacion_eur: toNumber(row.facturacion_eur),
    facturacion_por_empleado: toNumber(row.facturacion_por_empleado),
    num_registros_mx: row.num_registros_mx,
    tasa_adopcion_cloud_sector: row.tasa_adopcion_cloud_sector,
    tasa_incidentes_sector: row.tasa_incidentes_sector,
    tasa_backup_sector: row.tasa_backup_sector,
    tasa_formacion_ciber_sector: row.tasa_formacion_ciber_sector,
    tasa_aumento_inversion_ciber_sector: row.tasa_aumento_inversion_ciber_sector,
    tasa_incidentes_region: row.tasa_incidentes_region,
    // Los "faltante" son booleanos en la base de datos y el modelo los quiere como 0 / 1
    num_registros_mx_faltante: row.num_registros_mx_faltante ? 1 : 0,
    tasa_adopcion_cloud_sector_faltante: row.tasa_adopcion_cloud_sector_faltante ? 1 : 0,
    tasa_incidentes_sector_faltante: row.tasa_incidentes_sector_faltante ? 1 : 0,
    tasa_backup_sector_faltante: row.tasa_backup_sector_faltante ? 1 : 0,
    tasa_formacion_ciber_sector_faltante: row.tasa_formacion_ciber_sector_faltante ? 1 : 0,
    tasa_aumento_inversion_ciber_sector_faltante: row.tasa_aumento_inversion_ciber_sector_faltante ? 1 : 0,
  };
}

// Convierte el lead_score del modelo en un entero de 0 a 100.
// El modelo es de regresión y a veces se pasa un poco (por ejemplo -0,11): se recorta.
export function toScore(leadScore: number): number {
  return Math.min(100, Math.max(0, Math.round(leadScore)));
}

// Un valor muy fuera de rango no es una empresa excepcional: casi seguro que los datos
// enviados al modelo estaban mal preparados. Se avisa en la consola para revisarlo.
export function isSuspiciousScore(leadScore: number): boolean {
  return leadScore < -5 || leadScore > 105;
}

export interface Product {
  name: string;
  score: number;
  reason: string;
  // true si el motivo es una estimación que el vendedor debe confirmar en la llamada
  estimated: boolean;
}

// Motivo del producto DMARC según la política detectada (en tono de posibilidad, no de certeza)
function dmarcReason(policy: string): string {
  if (policy === "ausente") return "No parece tener una política DMARC configurada";
  if (policy === "none") return "Su política DMARC parece no bloquear suplantaciones";
  if (policy === "quarantine") return "Su política DMARC parece proteger solo en parte";
  if (policy === "reject") return "Su política DMARC parece ya completa";
  return "No se ha podido leer su política DMARC";
}

// Productos de Hornet con su puntuación (columnas y_*) y el motivo, de más a menos recomendado.
// Los motivos son orientativos: se redactan como posibilidades, nunca como afirmaciones.
export function buildProducts(row: CompanyModelRow): Product[] {
  const products: Array<Product | null> = [
    row.y_email_security === null
      ? null
      : {
          name: "Email Security",
          score: Math.round(row.y_email_security),
          reason:
            row.proveedor_seguridad_detectado === "Ninguno"
              ? "No se ha detectado protección en su correo"
              : row.proveedor_seguridad_detectado === "Desconocido"
                ? "Su correo parece protegido por un proveedor no identificado"
                : `Su correo parece protegido por ${row.proveedor_seguridad_detectado}`,
          estimated: false,
        },
    row.y_dmarc === null
      ? null
      : {
          name: "DMARC Manager",
          score: Math.round(row.y_dmarc),
          reason: dmarcReason(row.dmarc_policy),
          estimated: false,
        },
    row.y_awareness === null
      ? null
      : {
          name: "Security Awareness",
          score: Math.round(row.y_awareness),
          reason: row.formacion_ciber
            ? "Es posible que ya forme a su plantilla"
            : "Es posible que no forme a su plantilla en ciberseguridad",
          estimated: true,
        },
    row.y_backup === null
      ? null
      : {
          name: "365 Total Backup",
          score: Math.round(row.y_backup),
          reason: row.tiene_backup
            ? "Es posible que ya haga copias de seguridad"
            : "Es posible que no haga copias de seguridad",
          estimated: true,
        },
  ];
  return products.filter((product): product is Product => product !== null).sort((a, b) => b.score - a.score);
}
