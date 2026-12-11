import { ApiStatus } from '../components/ApiStatus';
import { SpainMap } from '../features/heatmap/SpainMap';

export default function DashboardPage() {
  return (
    <section className="page page--map">
      <h1>Mapa de pymes</h1>
      <ApiStatus />
      <SpainMap />
    </section>
  );
}
