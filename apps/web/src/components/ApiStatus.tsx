import { useEffect, useState } from 'react';
import { getHealth } from '../lib/apiClient';

type Status = 'loading' | 'ok' | 'error';

/** Comprueba que el front habla con la API. Muestra los tres estados: carga, éxito y error. */
export function ApiStatus() {
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    let cancelled = false;

    async function check() {
      try {
        await getHealth();
        if (!cancelled) setStatus('ok');
      } catch {
        if (!cancelled) setStatus('error');
      }
    }

    void check();
    return () => {
      cancelled = true;
    };
  }, []);

  if (status === 'loading') return <p className="state state--loading">Conectando con la API…</p>;
  if (status === 'error')
    return <p className="state state--error">No se puede conectar con la API.</p>;
  return <p className="state state--ok">API conectada</p>;
}
