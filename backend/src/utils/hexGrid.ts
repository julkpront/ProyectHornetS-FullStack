// Rejilla de hexágonos para el mapa de calor.
// Cada empresa cae en un hexágono según su latitud y longitud, y contamos cuántas hay en cada uno.
// El frontend dibuja los hexágonos con los mismos dos números (size y lonScale).

// Tamaño del hexágono: distancia del centro a una esquina, en grados de latitud (unos 33 km)
export const hexSize = 0.3;

// En España un grado de longitud mide menos que uno de latitud (cos 40° ≈ 0,77).
// Sin esta corrección los hexágonos saldrían estirados.
export const lonScale = Math.cos((40 * Math.PI) / 180);

export interface HexZone {
  key: string; // identificador del hexágono, por ejemplo "12,-5"
  lat: number; // centro
  lon: number;
  total: number;
}

// Hexágono (q, r) en el que cae un punto. Fórmulas de rejilla axial con vértice arriba.
export function hexKey(lat: number, lon: number): string {
  const x = lon * lonScale;
  const y = lat;
  const q = ((Math.sqrt(3) / 3) * x - y / 3) / hexSize;
  const r = ((2 / 3) * y) / hexSize;

  // Redondeo al hexágono más cercano (en coordenadas cúbicas q + r + s = 0)
  const s = -q - r;
  let roundQ = Math.round(q);
  let roundR = Math.round(r);
  const roundS = Math.round(s);
  const diffQ = Math.abs(roundQ - q);
  const diffR = Math.abs(roundR - r);
  const diffS = Math.abs(roundS - s);
  if (diffQ > diffR && diffQ > diffS) roundQ = -roundR - roundS;
  else if (diffR > diffS) roundR = -roundQ - roundS;

  // "+ 0" evita que aparezca "-0" en la clave
  return `${roundQ + 0},${roundR + 0}`;
}

// Centro (latitud y longitud) de un hexágono a partir de su clave
export function hexCenter(key: string): { lat: number; lon: number } {
  const [q = 0, r = 0] = key.split(",").map(Number);
  const x = hexSize * Math.sqrt(3) * (q + r / 2);
  const y = hexSize * 1.5 * r;
  return { lat: Number(y.toFixed(5)), lon: Number((x / lonScale).toFixed(5)) };
}

// Agrupa los puntos en hexágonos y los devuelve de más a menos empresas
export function binByHex(points: Array<{ lat: number; lon: number }>): HexZone[] {
  const totals = new Map<string, number>();
  for (const point of points) {
    const key = hexKey(point.lat, point.lon);
    totals.set(key, (totals.get(key) ?? 0) + 1);
  }
  return [...totals.entries()]
    .map(([key, total]) => ({ key, ...hexCenter(key), total }))
    .sort((a, b) => b.total - a.total);
}
