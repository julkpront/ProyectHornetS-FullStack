import "leaflet/dist/leaflet.css";
import { useState } from "react";
import type { LeafletEvent, Map as LeafletMap, TileLayer as LeafletTileLayer } from "leaflet";
import { CircleMarker, MapContainer, Polygon, TileLayer, Tooltip } from "react-leaflet";
import type { Heat, HeatZone, MapLead } from "../services/map.service.ts";
import { heatColor, hexCorners } from "../utils/hexGrid.ts";
import { canariasBounds, peninsulaBounds, tileAttribution, tileUrl } from "../utils/mapViews.ts";
import { statusLabel } from "../utils/leadStatus.ts";
import MapErrorBoundary from "./MapErrorBoundary.tsx";
import StatusMessage from "./StatusMessage.tsx";

interface Props {
  heat: Heat | null;
  leads: MapLead[];
  selectedZone: string | null;
  onSelectZone: (zone: HeatZone) => void;
  onOpenLead: (domain: string) => void;
}

// Mensaje que sustituye al mapa si falla por completo
function MapError() {
  return (
    <StatusMessage type="error" title="Mapa no disponible">
      No se pudo cargar el mapa. Comprueba tu conexión e inténtalo de nuevo.
    </StatusMessage>
  );
}

// Mapa de España: hexágonos de calor (empresas por zona) y, encima, los leads como puntos
function SpainMapInner({ heat, leads, selectedZone, onSelectZone, onOpenLead }: Props) {
  const [map, setMap] = useState<LeafletMap | null>(null);
  const [showCanarias, setShowCanarias] = useState(false);
  const [tilesFailed, setTilesFailed] = useState(false);

  // Cambia entre la vista de la península y la de Canarias
  function toggleView() {
    const next = !showCanarias;
    setShowCanarias(next);
    map?.fitBounds(next ? canariasBounds : peninsulaBounds);
  }

  // Cuando Leaflet termina de cargar la vista, miramos si llegó al menos una tesela
  // (Leaflet marca las que cargan bien con la clase "leaflet-tile-loaded")
  function checkTiles(event: LeafletEvent) {
    const layer = event.target as LeafletTileLayer;
    if (!layer.getContainer()?.querySelector(".leaflet-tile-loaded")) {
      setTilesFailed(true);
    }
  }

  return (
    <div className="spain-map" role="region" aria-label="Mapa de España">
      <div className="spain-map__toolbar">
        <button type="button" className="btn btn--ghost" onClick={toggleView}>
          {showCanarias ? "Ver península" : "Ver Canarias"}
        </button>
      </div>
      {/* Si falla el fondo (las teselas), los datos se siguen viendo */}
      {tilesFailed && (
        <p className="spain-map__notice">No se pudo cargar el fondo del mapa. Los datos se muestran igualmente.</p>
      )}
      {/* preferCanvas: dibuja cientos de hexágonos sin ralentizar el navegador */}
      <MapContainer ref={setMap} bounds={peninsulaBounds} className="spain-map__canvas" scrollWheelZoom preferCanvas>
        <TileLayer
          url={tileUrl}
          attribution={tileAttribution}
          // OpenStreetMap pide saber desde qué web se usa: enviamos solo el dominio
          referrerPolicy="strict-origin-when-cross-origin"
          eventHandlers={{ load: checkTiles }}
        />

        {heat?.zones.map((zone) => {
          const color = heatColor(zone.total);
          const selected = zone.key === selectedZone;
          return (
            <Polygon
              key={zone.key}
              positions={hexCorners(zone.lat, zone.lon, heat.hex.size, heat.hex.lonScale)}
              pathOptions={{
                color: selected ? "#cadd37" : color,
                weight: selected ? 3 : 1,
                fillColor: color,
                fillOpacity: 0.6,
              }}
              eventHandlers={{ click: () => onSelectZone(zone) }}
            >
              <Tooltip sticky>{zone.total} empresas</Tooltip>
            </Polygon>
          );
        })}

        {leads.map((lead) => (
          <CircleMarker
            key={lead.domain}
            center={[lead.lat, lead.lon]}
            radius={6}
            pathOptions={{
              color: "#091621",
              weight: 1,
              fillColor: lead.mine ? "#cadd37" : "#abb8c3",
              fillOpacity: 1,
            }}
            eventHandlers={{ click: () => onOpenLead(lead.domain) }}
          >
            <Tooltip>
              {lead.domain} · {lead.mine ? "Tuyo" : "De otro vendedor"} · {statusLabel(lead.status)}
            </Tooltip>
          </CircleMarker>
        ))}
      </MapContainer>
    </div>
  );
}

export default function SpainMap(props: Props) {
  return (
    <MapErrorBoundary fallback={<MapError />}>
      <SpainMapInner {...props} />
    </MapErrorBoundary>
  );
}
