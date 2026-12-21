import { aCoordenada, aCuadricula, enEdificio } from "./geoCampus";
import type { Coordenada } from "./geometria";
import { CAMINOS, MAQUETA, type UV } from "./maqueta";
import { rodeaDeMas, rutaRecta, VELOCIDAD_A_PIE, type Ruta } from "./ruta";

/** Más lejos que esto de los caminos del campus, la ruta la da el servicio de calles */
const LEJOS_M = 60;

const largo = (a: UV, b: UV) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const clave = (p: UV) => p.join();

const TRAMOS = CAMINOS.flatMap(({ puntos }) =>
  puntos.slice(1).map((b, i): [UV, UV] => [puntos[i], b]),
);

/** El lugar de los caminos más cercano a `punto` */
function enCaminos(punto: UV) {
  let mejor = { lugar: punto, tramo: TRAMOS[0], lejos: Infinity };
  for (const tramo of TRAMOS) {
    const [a, b] = tramo;
    const d = largo(a, b);
    const t = ((punto[0] - a[0]) * (b[0] - a[0]) + (punto[1] - a[1]) * (b[1] - a[1])) / d ** 2;
    const k = Math.max(0, Math.min(1, t));
    const lugar: UV = [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
    const lejos = largo(punto, lugar);
    if (lejos < mejor.lejos) mejor = { lugar, tramo, lejos };
  }
  return mejor;
}

/** Entre los dos hay un edificio (sin contar aquel en el que esté alguno) */
function hayEdificio(a: UV, b: UV): boolean {
  const pasos = Math.ceil(largo(a, b));
  return MAQUETA.edificios.some((e) => {
    const dentro = (p: UV) => {
      const [x, y] = enEdificio(e, p);
      return Math.abs(x) < e.largo / 2 && Math.abs(y) < e.ancho / 2;
    };
    if (dentro(a) || dentro(b)) return false;
    for (let i = 1; i < pasos; i++) {
      const k = i / pasos;
      if (dentro([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k])) return true;
    }
    return false;
  });
}

/** El camino más corto por los andadores entre dos lugares que están sobre ellos (Dijkstra) */
function masCorto(desde: ReturnType<typeof enCaminos>, hasta: ReturnType<typeof enCaminos>): UV[] {
  const tramos: [UV, UV][] = [
    ...TRAMOS,
    ...desde.tramo.map((p): [UV, UV] => [desde.lugar, p]),
    ...hasta.tramo.map((p): [UV, UV] => [hasta.lugar, p]),
  ];
  if (desde.tramo === hasta.tramo) tramos.push([desde.lugar, hasta.lugar]);

  const fin = clave(hasta.lugar);
  const porVer = new Map([[clave(desde.lugar), { metros: 0, camino: [desde.lugar] }]]);
  const vistos = new Set<string>();
  while (porVer.size > 0) {
    const [id, actual] = [...porVer].reduce((a, b) => (b[1].metros < a[1].metros ? b : a));
    if (id === fin) return actual.camino;
    porVer.delete(id);
    vistos.add(id);
    const aqui = actual.camino[actual.camino.length - 1];
    for (const [a, b] of tramos) {
      const otro = clave(a) === id ? b : clave(b) === id ? a : null;
      if (!otro || vistos.has(clave(otro))) continue;
      const metros = actual.metros + largo(aqui, otro);
      if (metros < (porVer.get(clave(otro))?.metros ?? Infinity)) {
        porVer.set(clave(otro), { metros, camino: [...actual.camino, otro] });
      }
    }
  }
  return [desde.lugar, hasta.lugar];
}

/**
 * Ruta a pie dentro del campus, por sus andadores y sin cruzar edificios. `null` si alguno está
 * lejos de ellos. Si no hay nada en medio y rodear no tiene sentido, va directo.
 */
export function rutaCampus(desde: Coordenada, hasta: Coordenada): Ruta | null {
  const a = aCuadricula(desde);
  const b = aCuadricula(hasta);
  const inicio = enCaminos(a);
  const final = enCaminos(b);
  if (inicio.lejos > LEJOS_M || final.lejos > LEJOS_M) return null;

  const camino = [a, ...masCorto(inicio, final), b];
  const metros = camino.slice(1).reduce((total, p, i) => total + largo(camino[i], p), 0);
  if (rodeaDeMas(metros, desde, hasta) && !hayEdificio(a, b)) return rutaRecta(desde, hasta);
  return {
    puntos: [desde, ...camino.slice(1, -1).map(aCoordenada), hasta],
    metros,
    segundos: metros / VELOCIDAD_A_PIE,
    aproximada: false,
  };
}
