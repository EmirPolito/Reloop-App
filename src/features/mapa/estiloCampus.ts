import { PLANO, type Punto } from "./plano";

/** Mapa plano, como el de una app de navegación: calles blancas, bloques grises y sus nombres */
const TEMAS = {
  claro: {
    fondo: "#EEF0F2", verde: "#E0EBDC", estacionamiento: "#E3E6EA", edificio: "#D5DAE1",
    borde: "#BCC3CE", cancha: "#CFE0EE", calle: "#FFFFFF", orilla: "#D3D8DF",
    texto: "#6B7280", titulo: "#374151", entrada: "#1C77FF",
  },
  oscuro: {
    fondo: "#1B212A", verde: "#1D2A27", estacionamiento: "#222934", edificio: "#333C4A",
    borde: "#465163", cancha: "#24384C", calle: "#3D4756", orilla: "#141921",
    texto: "#9AA5B6", titulo: "#E5E9F0", entrada: "#6BA8FF",
  },
};

/** El fondo del mapa; también se usa mientras carga, para que no parpadee */
export const FONDO_MAPA = { claro: TEMAS.claro.fondo, oscuro: TEMAS.oscuro.fondo } as const;

type Propiedades = Record<string, string | number>;

function coleccion(lista: { tipo: "Polygon" | "LineString" | "Point"; puntos: Punto[]; datos?: Propiedades }[]) {
  return {
    type: "geojson",
    data: {
      type: "FeatureCollection",
      features: lista.map(({ tipo, puntos, datos = {} }) => ({
        type: "Feature",
        properties: datos,
        geometry: {
          type: tipo,
          coordinates: tipo === "Polygon" ? [[...puntos, puntos[0]]] : tipo === "Point" ? puntos[0] : puntos,
        },
      })),
    },
  };
}

const centro = (puntos: Punto[]): Punto => [
  puntos.reduce((suma, p) => suma + p[0], 0) / puntos.length,
  puntos.reduce((suma, p) => suma + p[1], 0) / puntos.length,
];

/** Un ancho en metros que crece con el zoom (a esta latitud, 74440 / 2^zoom metros por punto) */
const metros = (valor: number | unknown[]) => {
  const en = (zoom: number) => ["*", valor, 2 ** zoom / 74440];
  return ["interpolate", ["exponential", 2], ["zoom"], 15, en(15), 21, en(21)];
};

export function estiloCampus(modo: keyof typeof TEMAS) {
  const t = TEMAS[modo];
  const relleno = (id: string, color: string, borde?: string) => [
    { id, type: "fill", source: id, paint: { "fill-color": color } },
    ...(borde ? [{ id: `${id}-borde`, type: "line", source: id, paint: { "line-color": borde, "line-width": 1.2 } }] : []),
  ];
  const redonda = { "line-cap": "round", "line-join": "round" };
  const letras = (color: string) => ({ "text-color": color, "text-halo-color": t.calle, "text-halo-width": 1.4 });

  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      verde: coleccion(PLANO.verde.map((puntos) => ({ tipo: "Polygon", puntos }))),
      estacionamiento: coleccion(PLANO.estacionamientos.map((puntos) => ({ tipo: "Polygon", puntos }))),
      calle: coleccion(PLANO.calles.map((c) => ({ tipo: "LineString", puntos: c.puntos, datos: { nombre: c.nombre, ancho: c.ancho } }))),
      cancha: coleccion(PLANO.canchas.map((c) => ({ tipo: "Polygon", puntos: c.planta }))),
      edificio: coleccion(PLANO.edificios.map((e) => ({ tipo: "Polygon", puntos: e.planta }))),
      nombres: coleccion([
        ...PLANO.edificios.filter((e) => e.nombre).map((e) => ({ tipo: "Point" as const, puntos: [centro(e.planta)], datos: { nombre: e.nombre, clase: "edificio" } })),
        ...PLANO.canchas.map((c) => ({ tipo: "Point" as const, puntos: [centro(c.planta)], datos: { nombre: c.nombre, clase: "lugar" } })),
        ...PLANO.estacionamientos.map((e) => ({ tipo: "Point" as const, puntos: [centro(e)], datos: { nombre: "Estacionamiento", clase: "lugar" } })),
        { tipo: "Point", puntos: [PLANO.entrada], datos: { nombre: "Entrada", clase: "entrada" } },
      ]),
    },
    layers: [
      { id: "fondo", type: "background", paint: { "background-color": t.fondo } },
      ...relleno("verde", t.verde),
      ...relleno("estacionamiento", t.estacionamiento),
      { id: "calle-orilla", type: "line", source: "calle", layout: redonda, paint: { "line-color": t.orilla, "line-width": metros(["+", ["get", "ancho"], 1.4]) } },
      { id: "calle", type: "line", source: "calle", layout: redonda, paint: { "line-color": t.calle, "line-width": metros(["get", "ancho"]) } },
      // La banqueta alrededor de cada edificio
      { id: "banqueta-orilla", type: "line", source: "edificio", layout: redonda, paint: { "line-color": t.orilla, "line-width": metros(11.4) } },
      { id: "banqueta", type: "line", source: "edificio", layout: redonda, paint: { "line-color": t.calle, "line-width": metros(10) } },
      ...relleno("cancha", t.cancha, t.borde),
      ...relleno("edificio", t.edificio, t.borde),
      {
        id: "calle-nombre", type: "symbol", source: "calle",
        layout: { "symbol-placement": "line", "symbol-spacing": 320, "text-field": ["get", "nombre"], "text-font": ["Noto Sans Regular"], "text-size": 11 },
        paint: letras(t.texto),
      },
      {
        id: "nombres", type: "symbol", source: "nombres",
        layout: {
          "text-field": ["get", "nombre"],
          "text-font": ["case", ["==", ["get", "clase"], "lugar"], ["literal", ["Noto Sans Regular"]], ["literal", ["Noto Sans Bold"]]],
          "text-size": ["case", ["==", ["get", "clase"], "lugar"], 11, 12.5],
          "text-max-width": 7,
          // Los edificios mandan: si no caben todos los nombres, se ocultan los demás
          "symbol-sort-key": ["match", ["get", "clase"], "edificio", 0, "entrada", 1, 2],
        },
        paint: {
          "text-color": ["match", ["get", "clase"], "entrada", t.entrada, "edificio", t.titulo, t.texto],
          "text-halo-color": t.calle,
          "text-halo-width": 1.4,
        },
      },
    ],
  };
}
