import { Navigate, Outlet, useLocation } from 'react-router';
import { Loading } from '../components/Loading';
import { useAuth } from './AuthContext';

/** Protege las pantallas: sin sesión, redirige a /login recordando a dónde quería ir. */
export function RequireAuth() {
  const { status, retry } = useAuth();
  const location = useLocation();

  if (status === 'loading') return <Loading />;
  if (status === 'error') {
    return (
      <div className="page">
        <p className="state state--error">No se puede conectar con el servidor.</p>
        <button type="button" className="button" onClick={retry}>
          Reintentar
        </button>
      </div>
    );
  }
  if (status === 'anonymous') {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }
  return <Outlet />;
}
