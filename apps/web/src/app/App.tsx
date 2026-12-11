import { lazy, Suspense } from 'react';
import { createBrowserRouter, RouterProvider } from 'react-router';
import { AuthProvider } from './AuthContext';
import { Layout } from './Layout';
import { RequireAuth } from './RequireAuth';
import { Loading } from '../components/Loading';

// Carga diferida: cada pantalla se descarga solo cuando el usuario entra en ella.
const LoginPage = lazy(() => import('../pages/LoginPage'));
const DashboardPage = lazy(() => import('../pages/DashboardPage'));
const ScanPage = lazy(() => import('../pages/ScanPage'));
const LeadsPage = lazy(() => import('../pages/LeadsPage'));
const CampaignsPage = lazy(() => import('../pages/CampaignsPage'));
const NotFoundPage = lazy(() => import('../pages/NotFoundPage'));

function withSuspense(element: React.ReactNode) {
  return <Suspense fallback={<Loading />}>{element}</Suspense>;
}

const router = createBrowserRouter([
  { path: '/login', element: withSuspense(<LoginPage />) },
  {
    // Todo lo que cuelga de aquí exige sesión.
    element: <RequireAuth />,
    children: [
      {
        path: '/',
        element: <Layout />,
        children: [
          { index: true, element: withSuspense(<DashboardPage />) },
          { path: 'scan', element: withSuspense(<ScanPage />) },
          { path: 'leads', element: withSuspense(<LeadsPage />) },
          { path: 'campaigns', element: withSuspense(<CampaignsPage />) },
          { path: '*', element: withSuspense(<NotFoundPage />) },
        ],
      },
    ],
  },
]);

export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
    </AuthProvider>
  );
}
