import {
  distanciaAOrillaMetros,
  estaDentroDePoligono,
  type Coordenada,
} from "./geometria";

/**
 * Campus de la Universidad Tecnológica del Sureste de Veracruz (Nanchital), tal como lo
 * dibuja OpenStreetMap (way 283748899).
 */
export const CAMPUS_POLIGONO: readonly Coordenada[] = [
  { latitude: 18.0479153, longitude: -94.4034168 },
  { latitude: 18.0475052, longitude: -94.403232 },
  { latitude: 18.0472884, longitude: -94.4028807 },
  { latitude: 18.0471595, longitude: -94.402092 },
  { latitude: 18.0471654, longitude: -94.4015621 },
  { latitude: 18.0472416, longitude: -94.4012231 },
  { latitude: 18.0476693, longitude: -94.4009643 },
  { latitude: 18.0480735, longitude: -94.4007178 },
  { latitude: 18.0486418, longitude: -94.4004899 },
  { latitude: 18.0489992, longitude: -94.4003666 },
];

export const CAMPUS_CENTRO: Coordenada = {
  latitude: 18.0483577,
  longitude: -94.4013879,
};

/** Margen alrededor del campus que sigue contando ("campus y alrededores"), en metros */
export const MARGEN_CAMPUS_M = 100;

/**
 * Caja que contiene el campus con su margen. Las reglas de Firestore no pueden evaluar el
 * polígono, así que comprueban esta caja (que debe coincidir con `firestore.rules`) y la app
 * afina con el polígono.
 */
export const CAMPUS_CAJA = {
  sur: 18.0462,
  norte: 18.0499,
  oeste: -94.4044,
  este: -94.3994,
} as const;

/** Donde abre el mapa (en el plano, con las distancias ya abiertas de `plano.ts`) */
export const REGION_INICIAL = {
  latitude: 18.04796,
  longitude: -94.40132,
} as const;

/**
 * Hasta dónde se puede mover el mapa: solo la escuela y el monte que la rodea. Por el sur sobra
 * terreno para que las tarjetas no tapen los edificios.
 */
export const LIMITES_VISTA = {
  sur: 18.0443,
  norte: 18.0525,
  oeste: -94.4056,
  este: -94.3984,
} as const;

/** `true` si el punto está dentro del campus o a menos de `margen` metros de su orilla */
export function estaEnCampus(
  punto: Coordenada,
  margen: number = MARGEN_CAMPUS_M,
): boolean {
  return (
    estaDentroDePoligono(punto, CAMPUS_POLIGONO) ||
    distanciaAOrillaMetros(punto, CAMPUS_POLIGONO) <= margen
  );
}

/** `true` si el punto cabe en la caja que revisan las reglas */
export function estaEnCajaDelCampus(punto: Coordenada): boolean {
  return (
    punto.latitude >= CAMPUS_CAJA.sur &&
    punto.latitude <= CAMPUS_CAJA.norte &&
    punto.longitude >= CAMPUS_CAJA.oeste &&
    punto.longitude <= CAMPUS_CAJA.este
  );
}
