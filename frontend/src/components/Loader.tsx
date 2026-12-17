import { useEffect, useState } from "react";

// Indicador de carga. Si tarda más de 6 segundos, explica por qué:
// el servidor gratuito de Render se "duerme" y tarda en despertar.
// slowHint={false} lo oculta (en el análisis no se muestra: despertamos Render antes).
export default function Loader({ text = "Cargando…", slowHint = true }: { text?: string; slowHint?: boolean }) {
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 6000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="loader" role="status" aria-live="polite">
      <p>{text}</p>
      {slow && slowHint && <p className="loader__slow">El servidor puede tardar hasta un minuto en despertar la primera vez.</p>}
    </div>
  );
}
