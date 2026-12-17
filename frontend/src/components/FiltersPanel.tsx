import { useEffect, useState, type FormEvent } from "react";
import {
  mailOptions,
  protectionOptions,
  regions,
  sectors,
  type CompanyFilters,
} from "../utils/companyFilters.ts";

type Field = keyof CompanyFilters;

interface Props {
  id: string;
  open: boolean;
  filters: CompanyFilters;
  // Qué filtros se muestran (el mapa usa menos que la lista de leads)
  fields?: Field[];
  onApply: (filters: CompanyFilters) => void;
  onClose: () => void;
}

const allFields: Field[] = ["ccaa", "sector", "protection", "mail", "nis2"];

// Panel de filtros. En escritorio es una tarjeta bajo la barra de herramientas;
// en móvil sube desde abajo (hoja inferior) y oscurece el resto de la pantalla.
// Los cambios no se aplican hasta pulsar "Aplicar".
export default function FiltersPanel({ id, open, filters, fields = allFields, onApply, onClose }: Props) {
  const [draft, setDraft] = useState<CompanyFilters>(filters);

  // Al abrir, el borrador parte de los filtros que ya están aplicados
  useEffect(() => {
    if (open) setDraft(filters);
  }, [open, filters]);

  // Escape cierra el panel
  useEffect(() => {
    if (!open) return;
    function handleKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", handleKey);
    return () => window.removeEventListener("keydown", handleKey);
  }, [open, onClose]);

  if (!open) return null;

  // Cambia un filtro; el texto vacío significa "sin filtrar"
  function set(field: Field, value: string | boolean) {
    setDraft((current) => ({ ...current, [field]: value === "" || value === false ? undefined : value }));
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    onApply(draft);
  }

  return (
    <>
      <div className="filters__backdrop" onClick={onClose} aria-hidden="true" />
      <form id={id} className="card filters" onSubmit={handleSubmit} aria-label="Filtros">
        <div className="filters__head">
          <h2>Filtros</h2>
          <button type="button" className="btn btn--ghost" onClick={onClose}>
            Cerrar
          </button>
        </div>

        <div className="filters__grid">
          {fields.includes("ccaa") && (
            <div className="field">
              <label htmlFor={`${id}-ccaa`}>Comunidad</label>
              <select id={`${id}-ccaa`} value={draft.ccaa ?? ""} onChange={(event) => set("ccaa", event.target.value)}>
                <option value="">Todas</option>
                {regions.map((region) => (
                  <option key={region} value={region}>
                    {region}
                  </option>
                ))}
              </select>
            </div>
          )}

          {fields.includes("sector") && (
            <div className="field">
              <label htmlFor={`${id}-sector`}>Sector</label>
              <select id={`${id}-sector`} value={draft.sector ?? ""} onChange={(event) => set("sector", event.target.value)}>
                <option value="">Todos</option>
                {sectors.map((sector) => (
                  <option key={sector} value={sector}>
                    {sector}
                  </option>
                ))}
              </select>
            </div>
          )}

          {fields.includes("protection") && (
            <div className="field">
              <label htmlFor={`${id}-protection`}>Protección actual</label>
              <select
                id={`${id}-protection`}
                value={draft.protection ?? ""}
                onChange={(event) => set("protection", event.target.value)}
              >
                <option value="">Cualquiera</option>
                {protectionOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {fields.includes("mail") && (
            <div className="field">
              <label htmlFor={`${id}-mail`}>Proveedor de correo</label>
              <select id={`${id}-mail`} value={draft.mail ?? ""} onChange={(event) => set("mail", event.target.value)}>
                <option value="">Cualquiera</option>
                {mailOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {fields.includes("nis2") && (
            <label className="filters__check" htmlFor={`${id}-nis2`}>
              <input
                id={`${id}-nis2`}
                type="checkbox"
                checked={draft.nis2 === true}
                onChange={(event) => set("nis2", event.target.checked)}
              />
              Solo sectores NIS2
            </label>
          )}
        </div>

        <div className="filters__actions">
          <button type="button" className="btn btn--ghost" onClick={() => onApply({})}>
            Quitar filtros
          </button>
          <button type="submit" className="btn btn--primary">
            Aplicar
          </button>
        </div>
      </form>
    </>
  );
}
