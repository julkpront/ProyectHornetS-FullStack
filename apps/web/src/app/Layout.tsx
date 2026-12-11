import { NavLink, Outlet } from 'react-router';
import { useAuth } from './AuthContext';

const NAV_ITEMS = [
  { to: '/', label: 'Mapa', end: true },
  { to: '/scan', label: 'Escanear', end: false },
  { to: '/leads', label: 'Leads', end: false },
  { to: '/campaigns', label: 'Campañas', end: false },
];

/** Estructura común: cabecera, contenido y navegación (abajo en móvil, a la izquierda en escritorio). */
export function Layout() {
  const { user, logout } = useAuth();

  async function handleLogout() {
    try {
      await logout();
    } catch {
      // Aunque falle la petición, el estado local ya queda sin sesión.
    }
  }

  return (
    <div className="layout">
      <header className="layout__header">
        <span className="layout__brand">Hornet Leads</span>
        <span className="layout__user">
          <span className="layout__email">{user?.email}</span>
          <button
            type="button"
            className="button button--ghost"
            onClick={() => void handleLogout()}
          >
            Salir
          </button>
        </span>
      </header>
      <main className="layout__main">
        <Outlet />
      </main>
      <nav className="layout__nav" aria-label="Navegación principal">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? 'nav-link nav-link--active' : 'nav-link')}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
