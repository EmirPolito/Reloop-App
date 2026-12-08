import { distanciaMetros, largoLineaMetros, type Coordenada } from "./geometria";
import type { Ruta } from "./ruta";

/** Puntos "lat,lng;lat,lng;…"; `null` si no forman un camino */
export function leerRecorrido(texto: string | undefined): Coordenada[] | null {
  const puntos = (texto ?? "")
    .split(";")
    .map((par) => par.split(",").map(Number))
    .filter((par) => par.length === 2 && par.every(Number.isFinite))
    .map(([latitude, longitude]) => ({ latitude, longitude }));
  return puntos.length > 1 ? puntos : null;
}

/** Solo en desarrollo: la calle donde se simula un encuentro en vez de abrir el mapa real */
export const RECORRIDO_SIMULADO = __DEV__
  ? leerRecorrido(process.env.EXPO_PUBLIC_MAPA_SIMULACION)
  : null;

const ESPERA_S = 4;
const CAMINATA_S = 30;
/** Se detienen a estos metros: el mapa dibuja los avatares lado a lado */
const JUNTOS_M = 1;
/** Cuánto del camino recorre el comprador */
const PARTE_PROPIA = 0.3;
const VELOCIDAD_A_PIE = 1.3;

/** El tramo del camino entre dos distancias desde su inicio, en metros */
function tramo(camino: readonly Coordenada[], desde: number, hasta: number): Coordenada[] {
  const puntoEn = (metros: number): Coordenada => {
    let resto = metros;
    for (let i = 1; i < camino.length; i++) {
      const a = camino[i - 1];
      const b = camino[i];
      const largo = distanciaMetros(a, b);
      if (resto <= largo) {
        const t = resto / largo;
        return {
          latitude: a.latitude + (b.latitude - a.latitude) * t,
          longitude: a.longitude + (b.longitude - a.longitude) * t,
        };
      }
      resto -= largo;
    }
    return camino[camino.length - 1];
  };
  const intermedios = camino.filter((_, i) => {
    const d = largoLineaMetros(camino.slice(0, i + 1));
    return d > desde && d < hasta;
  });
  return [puntoEn(desde), ...intermedios, puntoEn(hasta)];
}

function rutaDe(puntos: Coordenada[], metros: number): Ruta {
  return { puntos, metros, segundos: metros / VELOCIDAD_A_PIE, aproximada: false };
}

/**
 * Cómo va el encuentro simulado a los `segundos` de empezar: espera la respuesta y después el
 * vendedor camina hacia ti, que también avanzas un poco.
 */
export function momentoSimulado(recorrido: readonly Coordenada[], segundos: number) {
  const total = largoLineaMetros(recorrido);
  const avance = Math.min(1, Math.max(0, (segundos - ESPERA_S) / CAMINATA_S));
  const caminado = (total - JUNTOS_M) * avance;
  const puntos = tramo(recorrido, caminado * PARTE_PROPIA, total - caminado * (1 - PARTE_PROPIA));
  const metros = total - caminado;
  const ruta = rutaDe(puntos, metros);
  return {
    estado: segundos < ESPERA_S ? ("pendiente" as const) : ("aceptado" as const),
    llegaron: avance === 1,
    yo: puntos[0],
    otro: puntos[puntos.length - 1],
    ruta,
  };
}

/** El vendedor a media calle y los caminos hasta tres compradores: uno a cada lado y otro de frente */
export function caminosDeCompradores(recorrido: readonly Coordenada[]): Coordenada[][] {
  const total = largoLineaMetros(recorrido);
  const ida = tramo(recorrido, total * 0.45, total);
  const vuelta = tramo(recorrido, 0, total * 0.45).reverse();
  const yo = ida[0];
  const fin = ida[ida.length - 1];
  // Perpendicular a la calle
  const escala = Math.cos((yo.latitude * Math.PI) / 180);
  const frente = {
    latitude: yo.latitude + (fin.longitude - yo.longitude) * escala * 0.8,
    longitude: yo.longitude - ((fin.latitude - yo.latitude) / escala) * 0.8,
  };
  return [ida, vuelta, [yo, frente]];
}

/** El camino que falta cuando el comprador ya recorrió `avance` (0 a 1) hacia el vendedor */
export function rutaDelComprador(camino: readonly Coordenada[], avance: number): Ruta {
  const total = largoLineaMetros(camino);
  const metros = total - (total - JUNTOS_M) * avance;
  return rutaDe(tramo(camino, 0, metros), metros);
}
