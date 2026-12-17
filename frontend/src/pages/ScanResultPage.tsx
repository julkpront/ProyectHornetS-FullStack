import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog.tsx";
import Loader from "../components/Loader.tsx";
import ScanSteps, { ScanError } from "../components/ScanSteps.tsx";
import { usePageTitle } from "../hooks/usePageTitle.ts";
import { claimLead, saveLead } from "../services/leads.service.ts";
import { getCompany, getPrediction, type Company, type Prediction } from "../services/scan.service.ts";
import { isClosed, statusLabel } from "../utils/leadStatus.ts";

interface Analysis {
  company: Company;
  prediction: Prediction;
}

function AnalysisSummary({ company, prediction }: Analysis) {
  const { score, compatibleM365, products } = prediction;
  const summary = [company.name, company.sector, company.town, company.ccaa];
  if (company.employees != null) summary.push(`${company.employees} empleados`);

  return (
    <>
      <section className="card scan-score">
        <h2>Puntuación del lead</h2>
        {score === null ? (
          <>
            <strong>Sin puntuación</strong>
            <p>Faltan datos DNS para calcular la puntuación.</p>
          </>
        ) : (
          <>
            <div className="scan-score__value">
              <span><strong>{score}</strong> / 100</span>
              <meter aria-label="Puntuación comercial" min={0} max={100} value={score} />
            </div>
            {score === 0 ? (
              <p>Posiblemente su correo no es Microsoft 365.</p>
            ) : (
              <p>Cuanto más alta sea la puntuación, mayor será la prioridad de llamada.</p>
            )}
          </>
        )}
        <p>{summary.filter(Boolean).join(" · ")}</p>
        <p>Compatible con Microsoft 365: <b>{compatibleM365 ? "Sí" : "No"}</b></p>
      </section>
      <section className="scan-products">
        <h2>Qué ofrecerle</h2>
        {products.length === 0 && <p>No hay recomendaciones disponibles.</p>}
        <ul>
          {products.map((product) => (
            <li key={product.name}>
              <b>{product.name}</b>
              <meter aria-label={`Puntuación de ${product.name}`} min={0} max={100} value={product.score} />
              <strong>{product.score}</strong>
              <span>{product.reason}{product.estimated && " (estimación)"}</span>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}

function LeadActions({ prediction }: { prediction: Prediction }) {
  const navigate = useNavigate();
  const [saving, setSaving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<unknown>(null);
  const { lead, domain, activeLeads, maxActiveLeads, score } = prediction;
  const full = activeLeads >= maxActiveLeads;
  // Un lead cerrado (vendido o descartado) por otro vendedor se puede asignar
  const closed = lead !== null && !lead.mine && isClosed(lead.status);
  const blocked = full || (lead !== null && (!closed || !lead.id));

  async function save() {
    setSaving(true);
    setError(null);
    try {
      if (lead) {
        if (lead.id) await claimLead(lead.id);
      } else {
        await saveLead(domain);
      }
      // La pantalla de Leads muestra el aviso "Empresa guardada en tus leads"
      navigate("/leads", { state: { saved: domain } });
    } catch (error) {
      setError(error);
      setSaving(false);
      setConfirming(false);
    }
  }

  function handleClick() {
    if (saving || blocked) return;
    // Asignarse un lead ajeno pide confirmación; guardar uno nuevo no
    if (lead) setConfirming(true);
    else void save();
  }

  return (
    <>
      <div className="scan-owner">
        {!lead && !full && <p>Nadie tiene esta empresa todavía. Puedes guardarla.</p>}
        {lead?.mine && <p>Esta empresa ya está en tus leads. <Link to="/leads">Ver en Leads</Link></p>}
        {lead && !lead.mine && !closed && <p>El responsable de este lead es {lead.ownerEmail}.</p>}
        {closed && (
          <p>
            {lead.ownerEmail} lo marcó como {statusLabel(lead.status).toLowerCase()}. Puntuación anterior:{" "}
            {lead.score ?? "Sin puntuación"}.
            {!lead.id && " Falta el identificador del lead para poder asignártelo."}
          </p>
        )}
        <p>Tus leads activos: <b>{activeLeads} / {maxActiveLeads}</b></p>
      </div>
      {full && (
        <p>
          Has alcanzado el límite. Marca como vendido o descartado alguno de <Link to="/leads">tus leads</Link> para
          guardar más.
        </p>
      )}
      {error != null && <ScanError error={error} />}
      <div className="scan-actions">
        <button className="btn btn--primary" disabled={saving || blocked} onClick={handleClick}>
          {saving ? "Guardando…" : closed ? "Asignármelo" : "Guardar en Leads"}
        </button>
        <button className="btn btn--ghost" disabled={saving} onClick={() => navigate("/scan")}>Escanear otra</button>
      </div>

      {lead && (
        <ConfirmDialog
          open={confirming}
          title="¿Asignarte este lead?"
          confirmLabel="Asignármelo"
          busy={saving}
          onConfirm={() => void save()}
          onCancel={() => setConfirming(false)}
        >
          <p>
            <strong>{domain}</strong> pasará a tu nombre en estado pendiente y ocupará uno de tus huecos (
            {activeLeads + 1} / {maxActiveLeads}).
          </p>
          <p>
            Puntuación anterior: <strong>{lead.score ?? "Sin puntuación"}</strong> · Nueva:{" "}
            <strong>{score ?? "Sin puntuación"}</strong>
          </p>
        </ConfirmDialog>
      )}
    </>
  );
}

export default function ScanResultPage() {
  const { domain = "" } = useParams();
  usePageTitle(`Resultado de ${domain}`);
  const [analysis, setAnalysis] = useState<Analysis | null>(null);
  const [error, setError] = useState<unknown>(null);

  useEffect(() => {
    let active = true;
    async function loadAnalysis() {
      setAnalysis(null);
      setError(null);
      try {
        // El resumen de empresa también está disponible al entrar directamente por URL.
        const [company, prediction] = await Promise.all([getCompany(domain), getPrediction(domain)]);
        if (active) setAnalysis({ company, prediction });
      } catch (error) {
        if (active) setError(error);
      }
    }
    void loadAnalysis();
    return () => { active = false; };
  }, [domain]);

  return (
    <section className="page scan">
      <h1>{domain}</h1>
      <ScanSteps step={3} />
      {error != null ? <ScanError error={error} /> : analysis ? (
        <>
          <AnalysisSummary {...analysis} />
          <LeadActions prediction={analysis.prediction} />
        </>
      ) : <Loader text={`Analizando ${domain}…`} slowHint={false} />}
      {!analysis && (
        <div className="scan-actions">
          <Link className="btn btn--ghost" to="/scan">Escanear otra</Link>
        </div>
      )}
    </section>
  );
}
