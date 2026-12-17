import { useEffect } from "react";
import { ApiError } from "../services/apiClient.ts";
import { scanError } from "../services/scan.service.ts";
import StatusMessage from "./StatusMessage.tsx";
import "../styles/scan.css";

const steps = ["Datos", "Revisión", "Resultado"];

// Al volver al login recargamos la sesión del contexto de autenticación.
export function ScanError({ error }: { error: unknown }) {
  const status = error instanceof ApiError ? error.status : 0;
  return (
    <StatusMessage type="error">
      {scanError(error)}
      {status === 404 && " Revisa que el dominio esté bien escrito."}
      {status === 401 && <a href="/login"> Iniciar sesión</a>}
    </StatusMessage>
  );
}

export default function ScanSteps({ step }: { step: 1 | 2 | 3 }) {
  // El contenido tiene su propio scroll y el menú permanece fijo.
  useEffect(() => {
    document.getElementById("content")?.scrollTo(0, 0);
  }, [step]);

  return (
    <ol className="scan-steps" aria-label="Pasos del escaneo">
      {steps.map((label, index) => (
        <li key={label} aria-current={step === index + 1 ? "step" : undefined}>
          <span className="scan-steps__number">{index + 1}</span>
          <span className="scan-steps__mobile">Paso {step} de 3 · </span>
          {label}
        </li>
      ))}
    </ol>
  );
}
