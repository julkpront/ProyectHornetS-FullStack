import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import FiltersPanel from "../components/FiltersPanel.tsx";
import Loader from "../components/Loader.tsx";
import SpainMap from "../components/SpainMap.tsx";
import StatusMessage from "../components/StatusMessage.tsx";
import { usePageTitle } from "../hooks/usePageTitle.ts";
import { getHeat, getMapLeads, type Heat, type HeatZone, type MapLead } from "../services/map.service.ts";
import { countFilters, type CompanyFilters } from "../utils/companyFilters.ts";
import { heatSteps } from "../utils/hexGrid.ts";
import "../styles/map.css";

// Leyenda de colores del mapa de calor
function HeatLegend() {
  return (
    <div className="map-legend" aria-label="Leyenda">
      <p className="map-legend__title">Empresas por zona</p>
      <ul className="map-legend__steps">
        {heatSteps.map((step) => (
          <li key={step.label}>
            <span className="map-legend__swatch" style={{ background: step.color }} />
            {step.label}
          </li>
        ))}
      </ul>
      <ul className="map-legend__steps">
        <li>
          <span className="map-legend__dot map-legend__dot--mine" />
          Tus leads
        </li>
        <li>
          <span className="map-legend__dot" />
          Leads de otros
        </li>
      </ul>
    </div>
  );
}

// Pantalla 2: mapa de calor de pymes por zona (hexágonos) con los leads encima
export default function MapPage() {
  usePageTitle("Mapa");

  const navigate = useNavigate();
  const [filters, setFilters] = useState<CompanyFilters>({});
  const [showFilters, setShowFilters] = useState(false);
  const [showLeads, setShowLeads] = useState(true);
  const [heat, setHeat] = useState<Heat | null>(null);
  const [leads, setLeads] = useState<MapLead[]>([]);
  const [selected, setSelected] = useState<HeatZone | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Los leads no dependen de los filtros: se cargan una vez
  useEffect(() => {
    async function loadLeads() {
      try {
        setLeads(await getMapLeads());
      } catch (error) {
        setError((error as Error).message);
      }
    }
    void loadLeads();
  }, []);

  // El calor se vuelve a pedir cada vez que cambian los filtros
  useEffect(() => {
    let active = true;
    async function loadHeat() {
      setLoading(true);
      setError("");
      try {
        const result = await getHeat(filters);
        if (active) {
          setHeat(result);
          setSelected(null);
        }
      } catch (error) {
        if (active) setError((error as Error).message);
      } finally {
        if (active) setLoading(false);
      }
    }
    void loadHeat();
    return () => {
      active = false;
    };
  }, [filters]);

  const totalCompanies = useMemo(() => heat?.zones.reduce((sum, zone) => sum + zone.total, 0) ?? 0, [heat]);

  // Leads que caen en la zona seleccionada
  const zoneLeads = selected ? leads.filter((lead) => lead.zone === selected.key) : [];
  const mineInZone = zoneLeads.filter((lead) => lead.mine).length;
  const filterCount = countFilters(filters);

  return (
    <section className="page page--map">
      <div className="map-head">
        <h1>Mapa</h1>
        <div className="map-head__tools">
          <label className="map-head__check" htmlFor="show-leads">
            <input
              id="show-leads"
              type="checkbox"
              checked={showLeads}
              onChange={(event) => setShowLeads(event.target.checked)}
            />
            Ver leads
          </label>
          <button
            type="button"
            className="btn btn--ghost"
            aria-expanded={showFilters}
            aria-controls="map-filters"
            onClick={() => setShowFilters((value) => !value)}
          >
            Filtros{filterCount > 0 && ` (${filterCount})`}
          </button>
        </div>
      </div>

      <FiltersPanel
        id="map-filters"
        open={showFilters}
        filters={filters}
        fields={["mail", "protection", "sector"]}
        onApply={(next) => {
          setFilters(next);
          setShowFilters(false);
        }}
        onClose={() => setShowFilters(false)}
      />

      {error && <StatusMessage type="error">{error}</StatusMessage>}

      <p className="map-summary" aria-live="polite">
        {loading ? "Cargando datos…" : `${totalCompanies} empresas en ${heat?.zones.length ?? 0} zonas`}
        {filterCount > 0 && !loading && " con los filtros aplicados"}
      </p>

      {loading && !heat ? (
        <Loader text="Cargando mapa…" />
      ) : (
        <SpainMap
          heat={heat}
          leads={showLeads ? leads : []}
          selectedZone={selected?.key ?? null}
          onSelectZone={setSelected}
          onOpenLead={(domain) => navigate(`/result/${domain}`)}
        />
      )}

      {selected && (
        <div className="card map-zone" aria-live="polite">
          <div className="map-zone__head">
            <h2>Zona seleccionada</h2>
            <button type="button" className="btn btn--ghost" onClick={() => setSelected(null)}>
              Cerrar
            </button>
          </div>
          <p>
            <strong>{selected.total}</strong> empresas
            {filterCount > 0 && " que cumplen los filtros"} · <strong>{zoneLeads.length}</strong> ya son leads
            {zoneLeads.length > 0 && ` (${mineInZone} tuyos)`}
          </p>
          {zoneLeads.length > 0 && (
            <ul className="map-zone__leads">
              {zoneLeads.slice(0, 5).map((lead) => (
                <li key={lead.domain}>
                  <Link to={`/result/${lead.domain}`}>{lead.domain}</Link>
                  {lead.mine && <span className="chip chip--mine">Tú</span>}
                </li>
              ))}
            </ul>
          )}
          <Link className="btn btn--primary map-zone__scan" to="/scan">
            Escanear un dominio
          </Link>
        </div>
      )}

      <HeatLegend />
    </section>
  );
}
