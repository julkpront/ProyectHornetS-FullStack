import { useEffect, useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import ConfirmDialog from "../components/ConfirmDialog.tsx";
import FiltersPanel from "../components/FiltersPanel.tsx";
import LeadUsage, { usageLevel } from "../components/LeadUsage.tsx";
import Loader from "../components/Loader.tsx";
import StatusMessage from "../components/StatusMessage.tsx";
import { useAuth } from "../hooks/useAuth.ts";
import { usePageTitle } from "../hooks/usePageTitle.ts";
import { getLeads, setLeadStatus, type LeadList, type LeadRow } from "../services/leads.service.ts";
import { countFilters, type CompanyFilters } from "../utils/companyFilters.ts";
import { isClosed, statusLabel, statusOptions, type LeadStatus } from "../utils/leadStatus.ts";
import "../styles/leads.css";

// Cambio de estado que espera confirmación (vendido o descartado)
interface PendingChange {
  lead: LeadRow;
  status: LeadStatus;
}

// Etiqueta del responsable: "Tú" si es mío, el email si es de otro
function OwnerChip({ lead }: { lead: LeadRow }) {
  if (lead.mine) return <span className="chip chip--mine">Tú</span>;
  return <span className="leads__owner">{lead.ownerEmail}</span>;
}

// Estado: desplegable si puedo cambiarlo (mío o soy admin), etiqueta si no
function StatusCell({
  lead,
  canEdit,
  onChange,
}: {
  lead: LeadRow;
  canEdit: boolean;
  onChange: (lead: LeadRow, status: LeadStatus) => void;
}) {
  if (!canEdit) return <span className={`chip chip--${lead.status}`}>{statusLabel(lead.status)}</span>;

  return (
    <select
      className={`leads__status leads__status--${lead.status}`}
      aria-label={`Estado de ${lead.domain}`}
      value={lead.status}
      // Que el clic en el desplegable no abra el análisis de la fila
      onClick={(event) => event.stopPropagation()}
      onChange={(event) => onChange(lead, event.target.value as LeadStatus)}
    >
      {statusOptions.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

// Pantalla 4: todos los leads del equipo, con filtros, búsqueda y paginación.
// 4b: el responsable (o un admin) cambia el estado desde la propia lista.
export default function LeadsPage() {
  usePageTitle("Leads");

  const { isAdmin } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  // Viene de "Guardar en Leads" o "Asignármelo" en la pantalla de resultado
  const savedDomain = (location.state as { saved?: string } | null)?.saved;

  const [mine, setMine] = useState(false);
  const [search, setSearch] = useState("");
  const [query, setQuery] = useState(""); // búsqueda ya aplicada (con un pequeño retraso)
  const [filters, setFilters] = useState<CompanyFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [page, setPage] = useState(1);
  const [reload, setReload] = useState(0);

  const [data, setData] = useState<LeadList | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [actionMessage, setActionMessage] = useState<{ type: "ok" | "error"; text: string } | null>(null);

  const [pending, setPending] = useState<PendingChange | null>(null);
  const [changing, setChanging] = useState(false);

  // Espera a que el vendedor deje de escribir (300 ms) antes de buscar
  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim());
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  // Carga la lista cada vez que cambia algo de lo que se pide a la API
  useEffect(() => {
    let active = true;
    async function loadLeads() {
      setLoading(true);
      setLoadError("");
      try {
        const result = await getLeads({ ...filters, q: query || undefined, mine, page });
        if (active) setData(result);
      } catch (error) {
        if (active) setLoadError((error as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadLeads();
    return () => {
      active = false;
    };
  }, [filters, query, mine, page, reload]);

  // Guarda el estado nuevo y recarga la lista (cambia el contador de huecos)
  async function applyStatus(lead: LeadRow, status: LeadStatus) {
    setChanging(true);
    setActionMessage(null);
    try {
      await setLeadStatus(lead.id, status);
      setActionMessage({ type: "ok", text: `${lead.domain} ahora está ${statusLabel(status).toLowerCase()}.` });
      setReload((value) => value + 1);
    } catch (error) {
      setActionMessage({ type: "error", text: (error as Error).message });
    } finally {
      setChanging(false);
      setPending(null);
    }
  }

  function handleStatusChange(lead: LeadRow, status: LeadStatus) {
    if (status === lead.status) return;
    // Cerrar un lead (vendido o descartado) lo puede asignar otro vendedor: pedimos confirmación
    if (isClosed(status) && !isClosed(lead.status)) {
      setPending({ lead, status });
      return;
    }
    void applyStatus(lead, status);
  }

  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setQuery(search.trim());
    setPage(1);
  }

  function changeFilters(next: CompanyFilters) {
    setFilters(next);
    setPage(1);
    setShowFilters(false);
  }

  function changeMine(next: boolean) {
    setMine(next);
    setPage(1);
  }

  const leads = data?.leads ?? [];
  const filterCount = countFilters(filters);
  const level = data ? usageLevel(data.activeLeads, data.maxActiveLeads) : "ok";

  return (
    <section className="page leads">
      <h1>Leads</h1>

      {savedDomain && <StatusMessage type="ok">{savedDomain}: empresa guardada en tus leads.</StatusMessage>}

      {data && (
        <div className="leads__usage">
          <LeadUsage active={data.activeLeads} max={data.maxActiveLeads} label="Tus leads activos" />
          {level === "warn" && (
            <p className="leads__warning">
              Te quedan pocos huecos. Marca como vendido o descartado lo que ya no trabajes.
            </p>
          )}
          {level === "full" && (
            <p className="leads__warning leads__warning--full">
              Has llegado al límite. Para guardar más, marca alguno como vendido o descartado.
            </p>
          )}
        </div>
      )}

      <div className="leads__toolbar">
        <div className="segmented" role="group" aria-label="Qué leads ver">
          <button type="button" aria-pressed={!mine} onClick={() => changeMine(false)}>
            Todos
          </button>
          <button type="button" aria-pressed={mine} onClick={() => changeMine(true)}>
            Mis leads
          </button>
        </div>

        <form className="leads__search" role="search" onSubmit={handleSearch}>
          <label htmlFor="lead-search" className="visually-hidden">
            Buscar por dominio o empresa
          </label>
          <input
            id="lead-search"
            type="search"
            placeholder="Buscar dominio o empresa"
            maxLength={100}
            value={search}
            onChange={(event) => setSearch(event.target.value)}
          />
        </form>

        <button
          type="button"
          className="btn btn--ghost leads__filters-button"
          aria-expanded={showFilters}
          aria-controls="lead-filters"
          onClick={() => setShowFilters((value) => !value)}
        >
          Filtros{filterCount > 0 && ` (${filterCount})`}
        </button>
      </div>

      <FiltersPanel
        id="lead-filters"
        open={showFilters}
        filters={filters}
        onApply={changeFilters}
        onClose={() => setShowFilters(false)}
      />

      {actionMessage && (
        <StatusMessage type={actionMessage.type === "ok" ? "ok" : "error"}>{actionMessage.text}</StatusMessage>
      )}
      {loadError && <StatusMessage type="error">{loadError}</StatusMessage>}
      {loading && !data && <Loader text="Cargando leads…" />}

      {data && !loadError && leads.length === 0 && (
        <StatusMessage type="empty" title="No hay leads">
          {query || filterCount > 0 || mine ? (
            "Ningún lead cumple la búsqueda o los filtros."
          ) : (
            <>
              Todavía nadie ha guardado empresas. <Link to="/scan">Escanea un dominio</Link> para empezar.
            </>
          )}
        </StatusMessage>
      )}

      {leads.length > 0 && (
        <div className={loading ? "leads__results leads__results--loading" : "leads__results"} aria-busy={loading}>
          {/* Escritorio: tabla */}
          <div className="leads__table-wrap">
            <table className="leads__table">
              <thead>
                <tr>
                  <th scope="col">Dominio</th>
                  <th scope="col">Empresa</th>
                  <th scope="col">Sector</th>
                  <th scope="col">Comunidad</th>
                  <th scope="col" className="num">Empl.</th>
                  <th scope="col" className="num">Punt.</th>
                  <th scope="col">Responsable</th>
                  <th scope="col">Estado</th>
                </tr>
              </thead>
              <tbody>
                {leads.map((lead) => (
                  <tr key={lead.id} onClick={() => navigate(`/result/${lead.domain}`)}>
                    <td>
                      <Link to={`/result/${lead.domain}`} onClick={(event) => event.stopPropagation()}>
                        {lead.domain}
                      </Link>
                    </td>
                    <td>{lead.name || "—"}</td>
                    <td>{lead.sector || "—"}</td>
                    <td>{lead.ccaa || "—"}</td>
                    <td className="num">{lead.employees ?? "—"}</td>
                    <td className="num leads__score">{lead.score ?? "—"}</td>
                    <td>
                      <OwnerChip lead={lead} />
                    </td>
                    <td>
                      <StatusCell lead={lead} canEdit={lead.mine || isAdmin} onChange={handleStatusChange} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Móvil: tarjetas */}
          <ul className="leads__cards">
            {leads.map((lead) => (
              <li key={lead.id} className="card leads__card">
                <div className="leads__card-top">
                  <Link className="leads__card-domain" to={`/result/${lead.domain}`}>
                    {lead.domain}
                  </Link>
                  <OwnerChip lead={lead} />
                </div>
                <p className="leads__card-meta">
                  {[lead.name, lead.sector, lead.ccaa].filter(Boolean).join(" · ")}
                  {lead.employees != null && ` · ${lead.employees} empl.`}
                </p>
                <div className="leads__card-bottom">
                  <span>
                    Puntuación <strong className="leads__score">{lead.score ?? "—"}</strong>
                  </span>
                  <StatusCell lead={lead} canEdit={lead.mine || isAdmin} onChange={handleStatusChange} />
                </div>
              </li>
            ))}
          </ul>

          {data && data.totalPages > 1 && (
            <nav className="leads__pagination" aria-label="Páginas">
              <button
                type="button"
                className="btn btn--ghost"
                disabled={page <= 1 || loading}
                onClick={() => setPage((value) => value - 1)}
              >
                Anterior
              </button>
              <span>
                Página {data.page} de {data.totalPages}
              </span>
              <button
                type="button"
                className="btn btn--ghost"
                disabled={page >= data.totalPages || loading}
                onClick={() => setPage((value) => value + 1)}
              >
                Siguiente
              </button>
            </nav>
          )}
        </div>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={pending?.status === "vendido" ? "¿Marcar como vendido?" : "¿Marcar como descartado?"}
        confirmLabel={pending ? `Marcar ${statusLabel(pending.status).toLowerCase()}` : "Confirmar"}
        busy={changing}
        onConfirm={() => pending && void applyStatus(pending.lead, pending.status)}
        onCancel={() => setPending(null)}
      >
        <p>
          <strong>{pending?.lead.domain}</strong> dejará de contar entre tus leads activos y liberará un hueco.
        </p>
        <p>Otro vendedor podrá asignársela después, por ejemplo para ofrecerle otro producto.</p>
      </ConfirmDialog>
    </section>
  );
}
