import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
// Tipografía de la web de Hornetsecurity (Bai Jamjuree, licencia OFL), servida desde nuestro dominio:
// sin llamadas a Google Fonts (privacidad/RGPD) y compatible con la CSP (font-src 'self').
import '@fontsource/bai-jamjuree/latin-300.css';
import '@fontsource/bai-jamjuree/latin-400.css';
import '@fontsource/bai-jamjuree/latin-500.css';
import '@fontsource/bai-jamjuree/latin-600.css';
import { App } from './app/App';
import './styles.css';

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error('No se encontró el elemento #root');
}

createRoot(rootElement).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
