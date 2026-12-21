import { geoCampus } from "./logica/geoCampus";

/** El fondo del mapa; también se usa mientras carga, para que no parpadee */
export const FONDO_MAPA = { claro: "#F4F5F7", oscuro: "#17191E" } as const;

type Modo = keyof typeof FONDO_MAPA;

const COLORES = {
  claro: {
    calle: "#FFFFFF", orilla: "#E2E5EA", verde: "#EDF1EE", agua: "#DFE7EE",
    edificio: "#EAECF0", borde: "#DCE0E6", texto: "#A0A7B2", nombre: "#7A828E", halo: "#F8F9FA",
  },
  oscuro: {
    calle: "#2A2E36", orilla: "#101216", verde: "#191D1D", agua: "#16202A",
    edificio: "#1F2329", borde: "#2C313A", texto: "#6C7482", nombre: "#9BA3B0", halo: "#17191E",
  },
} satisfies Record<Modo, Record<string, string>>;

/** Metros a píxeles: el ancho de las calles crece con el zoom, como en la calle de verdad */
function metros(ancho: unknown, extraPx = 0) {
  // Píxeles por metro en la latitud de la escuela
  const en = (zoom: number) => ["+", ["*", ancho, 2 ** zoom / 74420], extraPx];
  return ["interpolate", ["exponential", 2], ["zoom"], 12, en(12), 20, en(20)];
}

const ANCHO_CALLE = [
  "match", ["get", "class"],
  ["motorway", "trunk", "primary", "secondary"], 10,
  "tertiary", 9,
  "minor", 6,
  "service", 5,
  2,
];

const LETRA = ["Noto Sans Regular"];
const REDONDA = { "line-cap": "round", "line-join": "round" };

/**
 * Gris claro con las calles blancas (o su versión de noche). Las calles de alrededor son las de
 * OpenStreetMap (con OpenFreeMap, gratis y sin clave); el campus, el calcado de la foto satelital.
 */
export function estiloCampus(modo: Modo) {
  const c = COLORES[modo];
  const es = (que: string) => ["==", ["get", "que"], que];
  const campus = { source: "campus" };
  const calles = { source: "calles", "source-layer": "transportation", filter: ["==", ["geometry-type"], "LineString"] };
  return {
    version: 8,
    glyphs: "https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf",
    sources: {
      calles: { type: "vector", url: "https://tiles.openfreemap.org/planet" },
      campus: { type: "geojson", data: geoCampus() },
    },
    layers: [
      { id: "fondo", type: "background", paint: { "background-color": FONDO_MAPA[modo] } },
      { id: "verde", type: "fill", source: "calles", "source-layer": "landcover", filter: ["in", ["get", "class"], ["literal", ["grass", "wood"]]], paint: { "fill-color": c.verde } },
      { id: "agua", type: "fill", source: "calles", "source-layer": "water", paint: { "fill-color": c.agua } },
      // Primero todas las orillas y después lo blanco: así los cruces quedan unidos
      { id: "calles-orilla", type: "line", ...calles, layout: REDONDA, paint: { "line-color": c.orilla, "line-width": metros(ANCHO_CALLE, 1.6) } },
      { id: "camino-orilla", type: "line", ...campus, filter: es("camino"), layout: REDONDA, paint: { "line-color": c.orilla, "line-width": metros(["get", "ancho"], 1.6) } },
      { id: "calles", type: "line", ...calles, layout: REDONDA, paint: { "line-color": c.calle, "line-width": metros(ANCHO_CALLE) } },
      { id: "camino", type: "line", ...campus, filter: es("camino"), layout: REDONDA, paint: { "line-color": c.calle, "line-width": metros(["get", "ancho"]) } },
      { id: "edificio", type: "fill", ...campus, filter: es("edificio"), paint: { "fill-color": c.edificio } },
      { id: "edificio-orilla", type: "line", ...campus, filter: es("edificio"), layout: REDONDA, paint: { "line-color": c.borde, "line-width": 1 } },
      // La ruta se mete aquí, debajo de los nombres
      {
        id: "nombres-calles", type: "symbol", source: "calles", "source-layer": "transportation_name",
        // Solo las vías principales: las calles chicas llenaban el mapa de letras
        filter: ["in", ["get", "class"], ["literal", ["primary", "secondary", "tertiary"]]],
        layout: { "symbol-placement": "line", "symbol-spacing": 320, "text-field": ["get", "name"], "text-font": LETRA, "text-size": 11, "text-letter-spacing": 0.02 },
        paint: { "text-color": c.texto, "text-halo-color": c.halo, "text-halo-width": 1.2 },
      },
      {
        id: "nombres-edificios", type: "symbol", ...campus, filter: es("nombre"),
        layout: { "text-field": ["get", "nombre"], "text-font": LETRA, "text-size": 12.5, "text-max-width": 6 },
        paint: { "text-color": c.nombre, "text-halo-color": c.halo, "text-halo-width": 1.2 },
      },
    ],
  };
}
