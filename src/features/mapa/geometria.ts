/** Un punto de la Tierra en grados */
export interface Coordenada {
  latitude: number;
  longitude: number;
}

const RADIO_TIERRA_M = 6_371_008.8;

function aRadianes(grados: number): number {
  return (grados * Math.PI) / 180;
}

/** Distancia en línea recta sobre la esfera (haversine), en metros */
export function distanciaMetros(a: Coordenada, b: Coordenada): number {
  const dLat = aRadianes(b.latitude - a.latitude);
  const dLon = aRadianes(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(aRadianes(a.latitude)) *
      Math.cos(aRadianes(b.latitude)) *
      Math.sin(dLon / 2) ** 2;
  return 2 * RADIO_TIERRA_M * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** Largo de una línea quebrada (suma de sus tramos), en metros */
export function largoLineaMetros(puntos: readonly Coordenada[]): number {
  let total = 0;
  for (let i = 1; i < puntos.length; i++) {
    total += distanciaMetros(puntos[i - 1], puntos[i]);
  }
  return total;
}

/** Plano local en metros (x al este, y al norte) alrededor de `origen`: sirve en distancias cortas */
export function aPlano(origen: Coordenada, punto: Coordenada): { x: number; y: number } {
  return {
    x:
      aRadianes(punto.longitude - origen.longitude) *
      RADIO_TIERRA_M *
      Math.cos(aRadianes(origen.latitude)),
    y: aRadianes(punto.latitude - origen.latitude) * RADIO_TIERRA_M,
  };
}

/** `true` si el punto cae dentro del polígono (regla de los cruces) */
export function estaDentroDePoligono(
  punto: Coordenada,
  poligono: readonly Coordenada[],
): boolean {
  const p = aPlano(punto, punto);
  const vertices = poligono.map((vertice) => aPlano(punto, vertice));
  let dentro = false;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[i];
    const b = vertices[j];
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      dentro = !dentro;
    }
  }
  return dentro;
}

/** Distancia del punto a la orilla más cercana del polígono, en metros */
export function distanciaAOrillaMetros(
  punto: Coordenada,
  poligono: readonly Coordenada[],
): number {
  const vertices = poligono.map((vertice) => aPlano(punto, vertice));
  let minima = Infinity;
  for (let i = 0, j = vertices.length - 1; i < vertices.length; j = i++) {
    const a = vertices[j];
    const b = vertices[i];
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const largo2 = dx * dx + dy * dy;
    // Proyección del origen (el punto) sobre el segmento, acotada a sus extremos
    const t = largo2 === 0 ? 0 : Math.max(0, Math.min(1, (-a.x * dx - a.y * dy) / largo2));
    minima = Math.min(minima, Math.hypot(a.x + t * dx, a.y + t * dy));
  }
  return minima;
}

/** Distancia legible: "35 m", "120 m", "1.2 km" */
export function formatearDistancia(metros: number): string {
  if (metros < 10) return "a unos pasos";
  if (metros < 1000) return `${Math.round(metros / 5) * 5} m`;
  return `${(metros / 1000).toFixed(1)} km`;
}

/** La distancia en pocas letras, para que quepa en un recuadro */
export function distanciaCorta(metros: number): string {
  return metros < 10 ? `${Math.max(1, Math.round(metros))} m` : formatearDistancia(metros);
}

/** Tiempo a pie legible a partir de los segundos: "1 min", "12 min" */
export function formatearDuracion(segundos: number): string {
  const minutos = Math.max(1, Math.round(segundos / 60));
  return `${minutos} min`;
}
