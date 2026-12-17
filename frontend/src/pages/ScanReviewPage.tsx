import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import Loader from "../components/Loader.tsx";
import ScanSteps, { ScanError } from "../components/ScanSteps.tsx";
import StatusMessage from "../components/StatusMessage.tsx";
import { usePageTitle } from "../hooks/usePageTitle.ts";
import { getCompany, type Company } from "../services/scan.service.ts";

const euros = new Intl.NumberFormat("es-ES", { style: "currency", currency: "EUR", maximumFractionDigits: 2 });

function yesNo(value: boolean | null) {
  if (value == null) return "Desconocido";
  return value ? "Sí" : "No";
}

function CompanyReview({ company }: { company: Company }) {
  const { revenue, employees, securityProvider } = company;
  const perEmployee = company.revenuePerEmployee ?? (revenue != null && employees ? revenue / employees : null);

  return (
    <>
      <div className="scan-review">
        <section className="card">
          <h2>Datos de la empresa</h2>
          <dl>
            <dt>Nombre</dt><dd>{company.name || "Sin datos"}</dd>
            <dt>Sector</dt><dd>{company.sector || "Sin datos"}</dd>
            <dt>Municipio · Comunidad autónoma</dt>
            <dd>{company.town || "Sin datos"} · {company.ccaa || "Sin datos"}</dd>
            <dt>Empleados · Facturación</dt>
            <dd>{employees ?? "Sin datos"} · {revenue != null ? euros.format(revenue) : "Sin datos"}</dd>
            <dt>Facturación por empleado</dt>
            <dd>{perEmployee != null ? euros.format(perEmployee) : "Sin datos"}</dd>
            <dt>Obligada por NIS2</dt><dd>{yesNo(company.nis2)}</dd>
          </dl>
        </section>
        <section className="card">
          <h2>Señales de correo y DNS</h2>
          <dl className="scan-dns">
            <dt>Proveedor de correo</dt><dd className={company.mailProvider === "M365" ? "detected" : ""}>{company.mailProvider || "Sin datos"}</dd>
            <dt>Correo Microsoft (MX)</dt><dd className={company.mxMicrosoft ? "detected" : ""}>{yesNo(company.mxMicrosoft)}</dd>
            <dt>Microsoft en SPF</dt><dd className={company.spfMicrosoft ? "detected" : ""}>{yesNo(company.spfMicrosoft)}</dd>
            <dt>Autodiscover Microsoft</dt><dd className={company.autodiscoverMicrosoft ? "detected" : ""}>{yesNo(company.autodiscoverMicrosoft)}</dd>
            <dt>Política SPF</dt><dd>{company.spfPolicy || "Sin datos"}</dd>
            <dt>Política DMARC</dt><dd className={company.dmarcPolicy === "none" ? "no-policy" : ""}>{company.dmarcPolicy || "Sin datos"}</dd>
            <dt>Protección de correo</dt><dd>{securityProvider || "Sin datos"}</dd>
          </dl>
        </section>
      </div>
      {securityProvider === "Hornetsecurity" && (
        <StatusMessage>Esta empresa ya usa Hornetsecurity. Comprueba si es cliente antes de llamar.</StatusMessage>
      )}
      {securityProvider === "Proofpoint" && (
        <StatusMessage>Su correo está protegido por Proofpoint, un competidor de Hornetsecurity.</StatusMessage>
      )}
    </>
  );
}

export default function ScanReviewPage() {
  const { domain = "" } = useParams();
  usePageTitle(`Revisión de ${domain}`);
  const [company, setCompany] = useState<Company | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    // Ignoramos respuestas que lleguen después de cambiar de empresa.
    let active = true;
    async function loadCompany() {
      setCompany(null);
      setError(null);
      try {
        const data = await getCompany(domain);
        if (active) setCompany(data);
      } catch (error) {
        if (active) setError(error);
      }
    }
    void loadCompany();
    return () => { active = false; };
  }, [domain]);

  return (
    <section className="page scan">
      <h1>{domain}</h1>
      <ScanSteps step={2} />
      {error != null ? <ScanError error={error} /> : company ? (
        <CompanyReview company={company} />
      ) : <Loader text={`Buscando ${domain}…`} />}
      <div className="scan-actions">
        {company && (
          <Link className="btn btn--primary" to={`/result/${encodeURIComponent(company.domain)}`}>Generar análisis</Link>
        )}
        <Link className="btn btn--ghost" to="/scan">Volver</Link>
      </div>
    </section>
  );
}
