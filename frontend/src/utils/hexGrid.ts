// Esquinas de un hexágono del mapa de calor, a partir de su centro.
// size y lonScale los envía la API (GET /api/map/heat) para que coincidan con su rejilla.
export function hexCorners(lat: number, lon: number, size: number, lonScale: number): Array<[number, number]> {
  const corners: Array<[number, number]> = [];
  for (let i = 0; i < 6; i++) {
    // Hexágono con un vértice arriba: esquinas a 30°, 90°, 150°...
    const angle = ((60 * i + 30) * Math.PI) / 180;
    corners.push([lat + size * Math.sin(angle), lon + (size * Math.cos(angle)) / lonScale]);
  }
  return corners;
}

// Tramos de la leyenda: hasta "max" empresas, ese color
export const heatSteps = [
  { max: 5, color: "#2b6f8f", label: "1 – 5" },
  { max: 15, color: "#3fa7c8", label: "6 – 15" },
  { max: 30, color: "#f2c94c", label: "16 – 30" },
  { max: 60, color: "#f2994a", label: "31 – 60" },
  { max: Infinity, color: "#eb5757", label: "Más de 60" },
];

export function heatColor(total: number): string {
  return heatSteps.find((step) => total <= step.max)?.color ?? "#eb5757";
}
