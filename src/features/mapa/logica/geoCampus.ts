import { aPlano, type Coordenada } from "./geometria";
import { GIRO, MAQUETA, ORIGEN, type Edificio, type UV } from "./maqueta";

const COS = Math.cos((GIRO * Math.PI) / 180);
const SEN = Math.sin((GIRO * Math.PI) / 180);
const CENTRO: Coordenada = { longitude: ORIGEN[0], latitude: ORIGEN[1] };
/** Metros por grado alrededor de la escuela */
const POR_GRADO = aPlano(CENTRO, { longitude: ORIGEN[0] + 1, latitude: ORIGEN[1] + 1 });

/** De la cuadrícula de la escuela (metros) a la Tierra */
export function aCoordenada([u, v]: UV): Coordenada {
  return {
    longitude: ORIGEN[0] + (u * COS + v * SEN) / POR_GRADO.x,
    latitude: ORIGEN[1] + (v * COS - u * SEN) / POR_GRADO.y,
  };
}

/** De la Tierra a la cuadrícula de la escuela (metros) */
export function aCuadricula(punto: Coordenada): UV {
  const { x, y } = aPlano(CENTRO, punto);
  return [x * COS - y * SEN, x * SEN + y * COS];
}

/** Un punto en las medidas propias de un edificio: desde su centro, a lo largo y a lo ancho */
export function enEdificio(edificio: Edificio, [u, v]: UV): UV {
  const angulo = ((edificio.angulo ?? 0) * Math.PI) / 180;
  const du = u - edificio.u;
  const dv = v - edificio.v;
  return [
    du * Math.cos(angulo) + dv * Math.sin(angulo),
    dv * Math.cos(angulo) - du * Math.sin(angulo),
  ];
}

function rectangulo({ u, v, largo, ancho, angulo = 0 }: Edificio): UV[] {
  const giro = (angulo * Math.PI) / 180;
  return [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => {
    const p = (a * largo) / 2;
    const q = (b * ancho) / 2;
    return [u + p * Math.cos(giro) - q * Math.sin(giro), v + p * Math.sin(giro) + q * Math.cos(giro)];
  });
}

type Propiedades = Record<string, string | number>;

function lngLat(punto: UV): [number, number] {
  const { longitude, latitude } = aCoordenada(punto);
  return [Number(longitude.toFixed(7)), Number(latitude.toFixed(7))];
}

function poligono(puntos: UV[], properties: Propiedades) {
  const orilla = puntos.map(lngLat);
  return { type: "Feature", properties, geometry: { type: "Polygon", coordinates: [[...orilla, orilla[0]]] } };
}

function linea(puntos: UV[], properties: Propiedades) {
  return { type: "Feature", properties, geometry: { type: "LineString", coordinates: puntos.map(lngLat) } };
}

/** El campus calcado, como lo dibuja MapLibre: los edificios con nombre y por dónde se anda */
export function geoCampus() {
  const conNombre = MAQUETA.edificios.filter((e) => e.nombre);
  return {
    type: "FeatureCollection",
    features: [
      ...MAQUETA.caminos.map((c) => linea(c.puntos, { que: "camino", ancho: c.ancho })),
      ...conNombre.map((e) => poligono(rectangulo(e), { que: "edificio" })),
      ...conNombre.map((e) => ({
        type: "Feature",
        properties: { que: "nombre", nombre: e.nombre },
        geometry: { type: "Point", coordinates: lngLat([e.u, e.v]) },
      })),
    ],
  };
}
