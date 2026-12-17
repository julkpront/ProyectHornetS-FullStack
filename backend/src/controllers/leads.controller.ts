import type { NextFunction, Request, Response } from "express";
import { matchedData } from "express-validator";
import { env } from "../config/env.ts";
import { findCompaniesByDomains, findModelRowByDomain } from "../models/companies.model.ts";
import {
  claimLead,
  countActiveLeads,
  createLead,
  findAllLeads,
  findLeadByDomain,
  findLeadById,
  setLeadStatus,
} from "../models/leads.model.ts";
import { scoreCompany } from "../models/prediction.model.ts";
import type { CompanyFilters } from "../utils/companyFilters.ts";
import { isClosed, type LeadStatus } from "../utils/leadStatus.ts";
import { normalizeDomain } from "../utils/ssrfGuard.ts";

// Leads que se ven en cada página de la lista
const pageSize = 20;

const limitMessage = () =>
  `Has llegado al máximo de ${env.maxActiveLeads} leads activos. Cierra alguno (vendido o descartado) para poder guardar más.`;

// POST /api/leads → guarda una empresa como lead del vendedor que ha iniciado sesión
export async function addLead(req: Request, res: Response, next: NextFunction) {
  try {
    const domain = normalizeDomain(String(req.body.domain));
    // El responsable sale de la sesión, nunca del body: nadie puede guardar leads a nombre de otro
    const userId = req.user!.id;

    // ¿Ya lo tiene alguien?
    const existing = await findLeadByDomain(domain);
    if (existing) {
      if (existing.userId === userId) {
        return res.status(409).json({ message: "Esta empresa ya está en tus leads." });
      }
      if (isClosed(existing.status)) {
        return res.status(409).json({
          message: `${existing.ownerEmail} cerró este lead (${existing.status}). Puedes asignártelo desde el análisis.`,
        });
      }
      return res.status(409).json({ message: `Este lead pertenece a ${existing.ownerEmail}.` });
    }

    // ¿Le queda hueco?
    if ((await countActiveLeads(userId)) >= env.maxActiveLeads) {
      return res.status(409).json({ message: limitMessage() });
    }

    // La empresa tiene que existir en los datos de Data Science
    const row = await findModelRowByDomain(domain);
    if (!row) {
      return res.status(404).json({ message: "No tenemos datos de este dominio." });
    }

    // La puntuación la vuelve a pedir el servidor: no nos fiamos de una que llegue en el body
    const score = await scoreCompany(row, domain);
    const lead = await createLead(domain, userId, score);
    res.status(201).json({ lead: { ...lead, mine: true } });
  } catch (error) {
    next(error);
  }
}

// GET /api/leads → lista con filtros y paginación (todos ven todos los leads)
export async function listLeads(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    // matchedData devuelve los filtros ya validados y convertidos (true/false, números...)
    const params = matchedData(req, { locations: ["query"] }) as CompanyFilters & {
      q?: string;
      mine?: boolean;
      page?: number;
    };
    const page = params.page ?? 1;

    // 1) Nuestra base de datos: los leads y su responsable
    let leads = await findAllLeads();
    if (params.mine) {
      leads = leads.filter((lead) => lead.userId === userId);
    }

    // 2) Base de datos de Data: los datos de esas empresas, aplicando los filtros
    const filters: CompanyFilters = {
      sector: params.sector,
      ccaa: params.ccaa,
      mail: params.mail,
      protection: params.protection,
      nis2: params.nis2,
    };
    const companies = await findCompaniesByDomains(
      leads.map((lead) => lead.domain),
      filters,
    );
    const companyByDomain = new Map(companies.map((company) => [company.domain, company]));

    // Unimos las dos: solo quedan los leads cuya empresa cumple los filtros
    const search = params.q?.toLowerCase();
    const rows = leads
      .filter((lead) => companyByDomain.has(lead.domain))
      .map((lead) => {
        const company = companyByDomain.get(lead.domain)!;
        return {
          id: lead.id,
          domain: lead.domain,
          name: company.name,
          sector: company.sector,
          ccaa: company.ccaa,
          employees: company.employees,
          score: lead.score,
          status: lead.status,
          ownerEmail: lead.ownerEmail,
          mine: lead.userId === userId,
        };
      })
      .filter((row) => !search || row.domain.includes(search) || row.name.toLowerCase().includes(search))
      // Mayor puntuación primero; los que no tienen puntuación, al final
      .sort((a, b) => (b.score ?? -1) - (a.score ?? -1) || a.domain.localeCompare(b.domain));

    const total = rows.length;
    const totalPages = Math.max(1, Math.ceil(total / pageSize));
    res.json({
      leads: rows.slice((page - 1) * pageSize, page * pageSize),
      page,
      totalPages,
      total,
      activeLeads: await countActiveLeads(userId),
      maxActiveLeads: env.maxActiveLeads,
    });
  } catch (error) {
    next(error);
  }
}

// PATCH /api/leads/:id/status → cambia el estado (solo el responsable o un admin)
export async function updateLeadStatus(req: Request, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    const status = req.body.status as LeadStatus;
    const user = req.user!;

    const lead = await findLeadById(id);
    if (!lead) {
      return res.status(404).json({ message: "Lead no encontrado." });
    }
    if (lead.userId !== user.id && user.role !== "admin") {
      return res.status(403).json({ message: "Solo el responsable del lead puede cambiar su estado." });
    }

    // Reabrir un lead cerrado vuelve a ocupar un hueco: hay que respetar el límite
    if (isClosed(lead.status) && !isClosed(status)) {
      if ((await countActiveLeads(lead.userId)) >= env.maxActiveLeads) {
        return res.status(409).json({ message: limitMessage() });
      }
    }

    const updated = await setLeadStatus(id, status);
    res.json({ lead: { ...updated, mine: updated?.userId === user.id } });
  } catch (error) {
    next(error);
  }
}

// POST /api/leads/:id/claim → "Asignármelo": un lead cerrado (vendido o descartado) pasa al vendedor que lo pide
export async function claimFinishedLead(req: Request, res: Response, next: NextFunction) {
  try {
    const id = Number(req.params.id);
    const userId = req.user!.id;

    const lead = await findLeadById(id);
    if (!lead) {
      return res.status(404).json({ message: "Lead no encontrado." });
    }
    if (!isClosed(lead.status)) {
      return res.status(409).json({ message: "Este lead sigue activo: no se puede asignar." });
    }
    if ((await countActiveLeads(userId)) >= env.maxActiveLeads) {
      return res.status(409).json({ message: limitMessage() });
    }

    // Puntuación nueva: puede haber cambiado desde que se guardó
    const row = await findModelRowByDomain(lead.domain);
    if (!row) {
      return res.status(404).json({ message: "No tenemos datos de este dominio." });
    }
    const score = await scoreCompany(row, lead.domain);

    const claimed = await claimLead(id, userId, score);
    if (!claimed) {
      // Entre la comprobación y el UPDATE, otro vendedor se lo asignó
      return res.status(409).json({ message: "Otro vendedor se ha asignado este lead antes que tú." });
    }
    res.json({ lead: { ...claimed, mine: true }, previousScore: lead.score });
  } catch (error) {
    next(error);
  }
}
