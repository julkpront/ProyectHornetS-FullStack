import { dsPool } from "../config/database.ts";
import type { CompanyFilters } from "../utils/companyFilters.ts";
import type { CompanyModelRow } from "../utils/leadScore.ts";

// Todo lo de este archivo LEE la base de datos de Data Science (tabla empresas).
// Nunca escribe en ella: solo hay SELECT.

// Datos de la empresa que se muestran al vendedor en la revisión (pantalla 3b)
export interface Company {
  domain: string;
  name: string;
  sector: string;
  ccaa: string;
  province: string;
  town: string;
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
  mxRecords: number | null;
}

// Una empresa por su dominio, con los nombres de campo en inglés para el frontend
export async function findCompanyByDomain(domain: string): Promise<Company | undefined> {
  try {
    const result = await dsPool.query<Company>(
      `SELECT dominio AS "domain", nombre AS "name", sector, ccaa,
              provincia AS "province", municipio AS "town",
              num_empleados AS "employees",
              facturacion_eur::float AS "revenue",
              facturacion_por_empleado::float AS "revenuePerEmployee",
              sector_nis2 AS "nis2",
              proveedor_correo AS "mailProvider",
              proveedor_seguridad_detectado AS "securityProvider",
              mx_microsoft_detectado AS "mxMicrosoft",
              spf_microsoft_detectado AS "spfMicrosoft",
              autodiscover_microsoft AS "autodiscoverMicrosoft",
              spf_policy AS "spfPolicy", dmarc_policy AS "dmarcPolicy",
              num_registros_mx AS "mxRecords"
       FROM empresas
       WHERE dominio = $1`,
      [domain],
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error en findCompanyByDomain:", (error as Error).message);
    throw error;
  }
}

// Los datos que necesita el modelo predictivo (los 26 campos) y las puntuaciones de productos
export async function findModelRowByDomain(domain: string): Promise<CompanyModelRow | undefined> {
  try {
    const result = await dsPool.query<CompanyModelRow>(
      `SELECT ccaa, sector, sector_nis2, proveedor_correo, proveedor_seguridad_detectado,
              mx_microsoft_detectado, spf_microsoft_detectado, autodiscover_microsoft,
              spf_policy, dmarc_policy, num_empleados, facturacion_eur, facturacion_por_empleado,
              num_registros_mx, tasa_adopcion_cloud_sector, tasa_incidentes_sector,
              tasa_backup_sector, tasa_formacion_ciber_sector, tasa_aumento_inversion_ciber_sector,
              tasa_incidentes_region, num_registros_mx_faltante, tasa_adopcion_cloud_sector_faltante,
              tasa_incidentes_sector_faltante, tasa_backup_sector_faltante,
              tasa_formacion_ciber_sector_faltante, tasa_aumento_inversion_ciber_sector_faltante,
              tiene_backup, formacion_ciber, y_email_security, y_backup, y_awareness, y_dmarc
       FROM empresas
       WHERE dominio = $1`,
      [domain],
    );
    return result.rows[0];
  } catch (error) {
    console.error("Error en findModelRowByDomain:", (error as Error).message);
    throw error;
  }
}

// Resumen de una empresa para la lista de Leads
export interface CompanySummary {
  domain: string;
  name: string;
  sector: string;
  ccaa: string;
  employees: number | null;
  lat: number | null;
  lon: number | null;
}

// Varias empresas a la vez (por sus dominios), aplicando los filtros que lleguen.
// Las dos bases de datos son distintas: no se puede hacer un JOIN con nuestra tabla leads,
// así que primero sacamos los dominios de nuestros leads y aquí pedimos sus datos.
export async function findCompaniesByDomains(
  domains: string[],
  filters: CompanyFilters = {},
): Promise<CompanySummary[]> {
  try {
    if (domains.length === 0) return [];
    const result = await dsPool.query<CompanySummary>(
      `SELECT dominio AS "domain", nombre AS "name", sector, ccaa,
              num_empleados AS "employees", lat, lon
       FROM empresas
       WHERE dominio = ANY($1)
         AND ($2::text IS NULL OR sector = $2)
         AND ($3::text IS NULL OR ccaa = $3)
         AND ($4::text IS NULL OR proveedor_correo = $4)
         AND ($5::text IS NULL OR proveedor_seguridad_detectado = $5)
         AND ($6::boolean IS NULL OR sector_nis2 = $6)`,
      [
        domains,
        filters.sector ?? null,
        filters.ccaa ?? null,
        filters.mail ?? null,
        filters.protection ?? null,
        filters.nis2 ?? null,
      ],
    );
    return result.rows;
  } catch (error) {
    console.error("Error en findCompaniesByDomains:", (error as Error).message);
    throw error;
  }
}

// Mapa de calor: coordenadas de las empresas que cumplen los filtros.
// Se agrupan en hexágonos en el controlador (utils/hexGrid.ts).
export async function findCompanyPoints(filters: CompanyFilters = {}): Promise<Array<{ lat: number; lon: number }>> {
  try {
    const result = await dsPool.query<{ lat: number; lon: number }>(
      `SELECT lat, lon
       FROM empresas
       WHERE lat IS NOT NULL AND lon IS NOT NULL
         AND ($1::text IS NULL OR sector = $1)
         AND ($2::text IS NULL OR ccaa = $2)
         AND ($3::text IS NULL OR proveedor_correo = $3)
         AND ($4::text IS NULL OR proveedor_seguridad_detectado = $4)
         AND ($5::boolean IS NULL OR sector_nis2 = $5)`,
      [filters.sector ?? null, filters.ccaa ?? null, filters.mail ?? null, filters.protection ?? null, filters.nis2 ?? null],
    );
    return result.rows;
  } catch (error) {
    console.error("Error en findCompanyPoints:", (error as Error).message);
    throw error;
  }
}
