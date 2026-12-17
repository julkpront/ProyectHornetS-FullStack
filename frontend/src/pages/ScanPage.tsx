import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import FormField from "../components/FormField.tsx";
import ScanSteps from "../components/ScanSteps.tsx";
import { usePageTitle } from "../hooks/usePageTitle.ts";
import { normalizeDomain } from "../services/scan.service.ts";

export default function ScanPage() {
  usePageTitle("Escanear empresa");
  const navigate = useNavigate();
  const [input, setInput] = useState("");
  const [error, setError] = useState("");

  // Solo validamos el dominio. La revisión se encarga de buscar la empresa.
  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const domain = normalizeDomain(input);
    if (!domain) {
      setError(input.trim() ? "Introduce un dominio válido, por ejemplo, empresa.es." : "El dominio es obligatorio.");
      return;
    }
    navigate(`/review/${encodeURIComponent(domain)}`);
  }

  return (
    <section className="page scan">
      <h1>Escanear empresa</h1>
      <ScanSteps step={1} />
      <form className="card scan-form" onSubmit={handleSubmit} noValidate>
        <FormField
          id="domain"
          label="Dominio *"
          hint="Solo el dominio. Ejemplo: empresa.es"
          placeholder="empresa.es"
          required
          inputMode="url"
          autoCapitalize="none"
          spellCheck={false}
          value={input}
          error={error}
          onChange={(event) => {
            setInput(event.target.value);
            setError("");
          }}
        />
        <div className="scan-actions">
          <button type="submit" className="btn btn--primary">Escanear</button>
        </div>
      </form>
    </section>
  );
}
