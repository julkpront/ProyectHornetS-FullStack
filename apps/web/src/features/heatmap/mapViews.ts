import type { LatLngBoundsExpression } from 'leaflet';

/**
 * Encuadres del mapa (sur-oeste, nor-este) en [latitud, longitud].
 * Canarias queda lejos de la península: por eso hay dos vistas y un botón para cambiar.
 */
export const MAP_VIEWS = {
  peninsula: [
    [35.8, -9.6], // sur-oeste: costa de Huelva / Portugal
    [43.9, 4.5], // nor-este: Cataluña / Menorca
  ],
  canarias: [
    [27.5, -18.3], // sur-oeste: El Hierro
    [29.5, -13.3], // nor-este: Lanzarote
  ],
} as const satisfies Record<string, LatLngBoundsExpression>;

export type MapView = keyof typeof MAP_VIEWS;

/** Teselas de OpenStreetMap: el host debe coincidir con el img-src de la CSP del backend. */
export const OSM_TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const OSM_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors';
