/**
 * La maqueta del campus, calcada de la foto satelital (Esri, febrero 2024) y de fotos de la escuela.
 *
 * Las medidas son metros [u, v] sobre la cuadrícula de la escuela: `u` hacia el oriente y `v` hacia
 * el norte, girada `GIRO` grados. Con ella los edificios quedan derechos, como están entre sí.
 */
export type UV = [number, number];

export const ORIGEN: [number, number] = [-94.4016, 18.0479];
export const GIRO = 3;

/** Un edificio: centro, largo, ancho y cuánto se aparta de la cuadrícula (grados) */
export interface Edificio {
  tipo: "aulas" | "losa" | "nave" | "caseta";
  u: number;
  v: number;
  largo: number;
  ancho: number;
  angulo?: number;
  /** Cómo se llama en el mapa */
  nombre?: string;
}

const EDIFICIOS: Edificio[] = [
  // Edificios A y B: dos plantas
  { tipo: "aulas", u: -21.5, v: -5.3, largo: 51, ancho: 24, nombre: "Edificio A" },
  { tipo: "aulas", u: 54.5, v: 57.8, largo: 50.5, ancho: 23, nombre: "Edificio B" },
  // Biblioteca y Química: una planta
  { tipo: "losa", u: 48.5, v: 22.8, largo: 41, ancho: 29.5, nombre: "Biblioteca" },
  { tipo: "losa", u: -4, v: -50.6, largo: 43.5, ancho: 26, nombre: "Química" },
  // CIC / FabLab, girado respecto a los demás
  { tipo: "nave", u: -146, v: -19, largo: 43, ancho: 27, angulo: 25, nombre: "CIC" },
  // Anexos de Química
  { tipo: "caseta", u: -13.5, v: -68, largo: 5, ancho: 5 },
  { tipo: "caseta", u: -1, v: -67.7, largo: 13, ancho: 7 },
  { tipo: "caseta", u: 16.5, v: -68, largo: 19, ancho: 8 },
  // La caseta de la entrada y la cocina, junto al estacionamiento
  { tipo: "caseta", u: -89, v: 1, largo: 6, ancho: 6 },
  { tipo: "caseta", u: -18, v: 53.5, largo: 12, ancho: 5.5, angulo: -67 },
];

/**
 * Por dónde se anda, con su ancho: lo que se dibuja y por donde van las rutas es lo mismo, así la
 * línea cae siempre sobre el camino. Los cruces comparten punto.
 */
export const CAMINOS: { ancho: number; puntos: UV[] }[] = [
  // La entrada desde la carretera, hasta la explanada
  { ancho: 7, puntos: [[-88.5, 52], [-87.5, 44], [-87, 34], [-86, 22], [-82, 11], [-76, 3]] },
  // Los dos pasillos del estacionamiento, unidos en las puntas
  { ancho: 6, puntos: [[-76, 3], [-69, 8], [-61, 12], [-48, 16.5], [-32, 22.5], [-19, 26.5]] },
  { ancho: 6, puntos: [[-69, 8], [-72, 26], [-68, 29.5], [-60, 33], [-48, 38], [-33.5, 44], [-26, 46.5], [-21, 45], [-20, 37], [-19, 26.5]] },
  // El patio de maniobras
  { ancho: 6, puntos: [[-76, 3], [-81, -8], [-82, -20]] },
  // Del estacionamiento, por el frente del Edificio B, y sus dos entradas
  { ancho: 4, puntos: [[-21, 45], [-8, 43], [14, 43], [27, 43], [71.5, 43], [80, 43]] },
  { ancho: 3, puntos: [[27, 43], [27, 52]] },
  { ancho: 3, puntos: [[71.5, 43], [71.5, 46]] },
  // El andador central
  { ancho: 3.5, puntos: [[14, 43], [14, -18.5], [14, -33]] },
  // El costado sur del Edificio A, con su segunda entrada, hasta el patio de maniobras
  { ancho: 3, puntos: [[14, -18.5], [-4.5, -18.5], [-48, -18.5], [-65, -19], [-82, -20]] },
  // La entrada principal del Edificio A
  { ancho: 3, puntos: [[-69, 8], [-61, -2], [-47, -3]] },
  // Química, de frente y por un lado
  { ancho: 3, puntos: [[14, -33], [-4, -33], [-4, -37.5]] },
  { ancho: 3, puntos: [[14, -33], [19.5, -36], [20, -54]] },
  // El CIC
  { ancho: 3, puntos: [[-81, -8], [-97, -9], [-104, -4], [-124, -5]] },
];

export const MAQUETA = {
  edificios: EDIFICIOS,
  caminos: CAMINOS,
};
