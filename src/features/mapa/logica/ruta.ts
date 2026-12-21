import { aPlano, distanciaMetros, largoLineaMetros, type Coordenada } from "./geometria";

/** Camino entre dos personas o hasta el punto de encuentro */
export interface Ruta {
  /** Línea a dibujar, de `desde` a `hasta` */
  puntos: Coordenada[];
  metros: number;
  /** Segundos a pie */
  segundos: number;
  /** `true` si es una línea recta porque el servicio de rutas no respondió */
  aproximada: boolean;
}

/** Velocidad al caminar para estimar el tiempo cuando no hay ruta real (m/s) */
export const VELOCIDAD_A_PIE = 1.3;
const SERVICIO =
  "https://routing.openstreetmap.de/routed-foot/route/v1/driving";
const ESPERA_MAXIMA_MS = 6000;

interface RespuestaRuta {
  code?: string;
  routes?: {
    distance?: number;
    duration?: number;
    geometry?: { coordinates?: [number, number][] };
  }[];
}

/** Línea recta entre los dos puntos, con la distancia exacta entre ellos */
export function rutaRecta(desde: Coordenada, hasta: Coordenada): Ruta {
  const metros = distanciaMetros(desde, hasta);
  return {
    puntos: [desde, hasta],
    metros,
    segundos: metros / VELOCIDAD_A_PIE,
    aproximada: true,
  };
}

/**
 * Interpreta la respuesta del servicio. El servicio ajusta cada punto a la calle o sendero
 * más cercano (dentro del campus puede quedar a decenas de metros), así que la ruta se une a
 * los puntos reales con un tramo recto y ese tramo se suma a la distancia y al tiempo.
 */
export function rutaDesdeRespuesta(
  respuesta: RespuestaRuta,
  desde: Coordenada,
  hasta: Coordenada,
): Ruta | null {
  const primera = respuesta.routes?.[0];
  const coordenadas = primera?.geometry?.coordinates;
  if (respuesta.code !== "Ok" || !coordenadas || coordenadas.length < 2) {
    return null;
  }
  const camino = coordenadas.map(([longitude, latitude]) => ({
    latitude,
    longitude,
  }));
  const puntos = [desde, ...camino, hasta];
  const tramosExtra =
    distanciaMetros(desde, camino[0]) +
    distanciaMetros(camino[camino.length - 1], hasta);
  const metros = (primera?.distance ?? largoLineaMetros(camino)) + tramosExtra;
  const segundos = (primera?.duration ?? 0) + tramosExtra / VELOCIDAD_A_PIE;
  return { puntos, metros, segundos, aproximada: false };
}

/**
 * Muchos andadores del campus no están en el mapa y el servicio rodea por la calle: una ruta así
 * de larga no es lo que se camina, y la línea recta da una distancia más cierta.
 */
export function rodeaDeMas(metros: number, desde: Coordenada, hasta: Coordenada): boolean {
  return metros > distanciaMetros(desde, hasta) * 1.6 + 20;
}

/** Si alguien se aparta más que esto del camino, hace falta otro */
const DESVIO_MAXIMO_M = 20;

/** El lugar del camino más cercano a `punto` */
function ubicarEnCamino(camino: readonly Coordenada[], punto: Coordenada) {
  const planos = camino.map((c) => aPlano(punto, c));
  let mejor = { tramo: 0, recorrido: 0, desvio: Infinity, lugar: camino[0] };
  let previo = 0;
  for (let i = 1; i < camino.length; i++) {
    const a = planos[i - 1];
    const dx = planos[i].x - a.x;
    const dy = planos[i].y - a.y;
    const largo = Math.hypot(dx, dy);
    const t = largo === 0 ? 0 : Math.max(0, Math.min(1, -(a.x * dx + a.y * dy) / largo ** 2));
    const desvio = Math.hypot(a.x + t * dx, a.y + t * dy);
    if (desvio < mejor.desvio) {
      mejor = {
        tramo: i,
        recorrido: previo + t * largo,
        desvio,
        lugar: {
          latitude: camino[i - 1].latitude + (camino[i].latitude - camino[i - 1].latitude) * t,
          longitude: camino[i - 1].longitude + (camino[i].longitude - camino[i - 1].longitude) * t,
        },
      };
    }
    previo += largo;
  }
  return mejor;
}

/**
 * La misma ruta, recortada a donde van ahora los dos: al caminar, la línea y la distancia bajan
 * sin pedir otra. `null` si alguno se salió del
 * camino o ya conviene ir directo.
 */
export function ajustarRuta(ruta: Ruta, desde: Coordenada, hasta: Coordenada): Ruta | null {
  const a = ubicarEnCamino(ruta.puntos, desde);
  const b = ubicarEnCamino(ruta.puntos, hasta);
  if (a.desvio > DESVIO_MAXIMO_M || b.desvio > DESVIO_MAXIMO_M || b.recorrido < a.recorrido) return null;
  const puntos = [desde, a.lugar, ...ruta.puntos.slice(a.tramo, b.tramo), b.lugar, hasta];
  const metros = a.desvio + (b.recorrido - a.recorrido) + b.desvio;
  if (rodeaDeMas(metros, desde, hasta)) return null;
  return { ...ruta, puntos, metros, segundos: ruta.metros > 0 ? ruta.segundos * (metros / ruta.metros) : 0 };
}

/**
 * Ruta a pie real entre dos puntos con el servicio gratuito de OpenStreetMap (solo se envían
 * las dos coordenadas). Si falla o tarda, devuelve la línea recta: la distancia siempre es
 * una cifra honesta, y `aproximada` avisa cuál es.
 */
export async function calcularRuta(
  desde: Coordenada,
  hasta: Coordenada,
  pedir: typeof fetch = fetch,
): Promise<Ruta> {
  const control = new AbortController();
  const temporizador = setTimeout(() => control.abort(), ESPERA_MAXIMA_MS);
  try {
    const url = `${SERVICIO}/${desde.longitude},${desde.latitude};${hasta.longitude},${hasta.latitude}?overview=full&geometries=geojson`;
    const respuesta = await pedir(url, { signal: control.signal });
    if (!respuesta.ok) return rutaRecta(desde, hasta);
    const ruta = rutaDesdeRespuesta(
      (await respuesta.json()) as RespuestaRuta,
      desde,
      hasta,
    );
    return ruta && !rodeaDeMas(ruta.metros, desde, hasta) ? ruta : rutaRecta(desde, hasta);
  } catch {
    return rutaRecta(desde, hasta);
  } finally {
    clearTimeout(temporizador);
  }
}
