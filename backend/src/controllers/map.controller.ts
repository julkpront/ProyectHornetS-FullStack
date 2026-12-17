import type { NextFunction, Request, Response } from "express";
import { matchedData } from "express-validator";
import { findCompaniesByDomains, findCompanyPoints } from "../models/companies.model.ts";
import { findAllLeads } from "../models/leads.model.ts";
import type { CompanyFilters } from "../utils/companyFilters.ts";
import { binByHex, hexKey, hexSize, lonScale } from "../utils/hexGrid.ts";

// GET /api/map/heat → cuántas empresas cumplen los filtros en cada hexágono (mapa de calor)
export async function getHeat(req: Request, res: Response, next: NextFunction) {
  try {
    const filters = matchedData(req, { locations: ["query"] }) as CompanyFilters;
    const points = await findCompanyPoints(filters);
    // hex: lo que necesita el frontend para dibujar cada hexágono alrededor de su centro
    res.json({ zones: binByHex(points), hex: { size: hexSize, lonScale } });
  } catch (error) {
    next(error);
  }
}

// GET /api/map/leads → los leads como puntos encima del mapa (míos y de otros)
export async function getMapLeads(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const leads = await findAllLeads();
    const companies = await findCompaniesByDomains(leads.map((lead) => lead.domain));
    const companyByDomain = new Map(companies.map((company) => [company.domain, company]));

    const points = leads
      .map((lead) => {
        const company = companyByDomain.get(lead.domain);
        return {
          domain: lead.domain,
          lat: company?.lat ?? null,
          lon: company?.lon ?? null,
          mine: lead.userId === userId,
          status: lead.status,
          // Hexágono del mapa de calor en el que cae (para contar leads por zona)
          zone: company?.lat != null && company?.lon != null ? hexKey(company.lat, company.lon) : null,
        };
      })
      // Sin coordenadas no se puede pintar
      .filter((point) => point.lat !== null && point.lon !== null);

    res.json({ leads: points });
  } catch (error) {
    next(error);
  }
}
