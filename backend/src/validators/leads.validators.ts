import { body, param, query } from "express-validator";
import { mailProviders, protections, regions, sectors } from "../utils/companyFilters.ts";
import { leadStatuses } from "../utils/leadStatus.ts";

// En la URL todo llega como texto: "true" / "false" se convierten en booleano
const toBoolean = (value: string) => value === "true";

// Filtros comunes a la lista de leads y al mapa (todos opcionales)
export const companyFilterRules = [
  query("sector", "El sector no existe.").optional().isIn(sectors),
  query("ccaa", "La comunidad autónoma no existe.").optional().isIn(regions),
  query("mail", "El proveedor de correo debe ser M365, Google u Otro.").optional().isIn(mailProviders),
  query("protection", "La protección debe ser Ninguno, Proofpoint, Desconocido o Hornetsecurity.")
    .optional()
    .isIn(protections),
  query("nis2", "nis2 debe ser true o false.").optional().isIn(["true", "false"]).customSanitizer(toBoolean),
];

// GET /api/leads
export const validateListLeads = [
  query("q", "La búsqueda es demasiado larga.").optional().isString().trim().isLength({ max: 100 }),
  query("mine", "mine debe ser true o false.").optional().isIn(["true", "false"]).customSanitizer(toBoolean),
  query("page", "La página debe ser un número mayor que 0.").optional().isInt({ min: 1, max: 1000 }).toInt(),
  ...companyFilterRules,
];

// POST /api/leads (el formato del dominio lo comprueba normalizeDomain en el controlador)
export const validateCreateLead = [
  body("domain", "El dominio es obligatorio.").isString().trim().notEmpty().isLength({ max: 253 }),
];

// Rutas con :id
export const validateLeadId = [param("id", "El identificador no es válido.").isInt({ min: 1 }).toInt()];

// PATCH /api/leads/:id/status
export const validateStatus = [
  body("status", "El estado debe ser pendiente, contactado, vendido o descartado.").isIn(leadStatuses),
];
