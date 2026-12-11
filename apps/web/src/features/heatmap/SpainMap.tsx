import 'leaflet/dist/leaflet.css';
import { useCallback, useState } from 'react';
import type { LeafletEvent, Map as LeafletMap, TileLayer as LeafletTileLayer } from 'leaflet';
import { MapContainer, TileLayer } from 'react-leaflet';
import { MAP_VIEWS, OSM_ATTRIBUTION, OSM_TILE_URL, type MapView } from './mapViews';
import { MapErrorBoundary } from './MapErrorBoundary';

function MapError() {
  return (
    <div className="map-error state state--error" role="alert">
      No se pudo cargar el mapa. Comprueba tu conexión e inténtalo de nuevo.
    </div>
  );
}

/**
 * Mapa base de España (spec 004). Todavía sin datos: la capa de calor llegará
 * cuando Data entregue las empresas.
 */
function SpainMapInner() {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [view, setView] = useState<MapView>('peninsula');
  const [tilesFailed, setTilesFailed] = useState(false);

  const showView = useCallback(
    (next: MapView) => {
      setView(next);
      map?.fitBounds(next === 'canarias' ? MAP_VIEWS.canarias : MAP_VIEWS.peninsula);
    },
    [map],
  );

  // Cuando Leaflet termina de cargar la vista ('load'), se mira el propio mapa:
  // Leaflet marca con la clase 'leaflet-tile-loaded' cada tesela que ha llegado bien.
  // Si no hay ninguna, el mapa ha fallado. Si fallan solo algunas, el mapa sigue siendo útil.
  const checkTilesLoaded = useCallback((event: LeafletEvent) => {
    const layer = event.target as LeafletTileLayer;
    if (!layer.getContainer()?.querySelector('.leaflet-tile-loaded')) setTilesFailed(true);
  }, []);

  if (tilesFailed) return <MapError />;

  const isPeninsula = view === 'peninsula';

  return (
    <div className="spain-map" role="region" aria-label="Mapa de España">
      <div className="spain-map__toolbar">
        <button
          type="button"
          className="button button--ghost"
          onClick={() => showView(isPeninsula ? 'canarias' : 'peninsula')}
        >
          {isPeninsula ? 'Ver Canarias' : 'Ver península'}
        </button>
      </div>
      <MapContainer
        ref={setMap}
        bounds={MAP_VIEWS.peninsula}
        className="spain-map__canvas"
        scrollWheelZoom
      >
        <TileLayer
          url={OSM_TILE_URL}
          attribution={OSM_ATTRIBUTION}
          // OpenStreetMap pide recibir el origen de la web; el resto de la app sigue con no-referrer.
          referrerPolicy="strict-origin-when-cross-origin"
          eventHandlers={{ load: checkTilesLoaded }}
        />
      </MapContainer>
    </div>
  );
}

export function SpainMap() {
  return (
    <MapErrorBoundary fallback={<MapError />}>
      <SpainMapInner />
    </MapErrorBoundary>
  );
}
