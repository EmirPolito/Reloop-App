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
  techo?: string;
}

const EDIFICIOS: Edificio[] = [
  // Edificios A y B: dos plantas, toldos verdes y techo de lámina a dos aguas
  { tipo: "aulas", u: -24, v: -8, largo: 55, ancho: 23 },
  { tipo: "aulas", u: 52, v: 55.5, largo: 55, ancho: 23 },
  // Biblioteca y Química: una planta con techo rojo
  { tipo: "losa", u: 45, v: 20, largo: 41, ancho: 30 },
  { tipo: "losa", u: -7, v: -54, largo: 44, ancho: 27 },
  // CIC / FabLab, girado respecto a los demás
  { tipo: "nave", u: -146, v: -19, largo: 43, ancho: 27, angulo: 25, techo: "#B05640" },
  // Anexos de Química
  { tipo: "caseta", u: -16, v: -71.5, largo: 8, ancho: 6, techo: "#A9ADAA" },
  { tipo: "caseta", u: -3, v: -71.5, largo: 12, ancho: 7, techo: "#B05640" },
  { tipo: "caseta", u: 15, v: -71.5, largo: 18, ancho: 7, techo: "#A9ADAA" },
  // La caseta de la entrada y la cocina, a un lado del patio del Edificio B
  { tipo: "caseta", u: -90, v: -3, largo: 6, ancho: 6, techo: "#B05640" },
  { tipo: "caseta", u: -9, v: 55, largo: 10, ancho: 12, techo: "#F4F4EF" },
];

/** Lo que va en el suelo, en el orden en que se pinta */
const SUELO: { color: "tierra" | "pavimento" | "anden"; puntos: UV[]; ancho?: number }[] = [
  { color: "tierra", puntos: [[-128, 12], [-104, 18], [-97, 2], [-100, -14], [-118, -18], [-128, -6]] },
  // Estacionamiento, que sube junto a la cocina, y el patio de maniobras
  {
    color: "pavimento",
    puntos: [[-82, 6], [-76, 21], [-38, 38], [-36, 64], [-16, 64], [-16, 44], [7, 40], [7, 7], [-56, 7]],
  },
  { color: "pavimento", puntos: [[-100, -14], [-97, 2], [-82, 8], [-56, 7], [-54, -4], [-62, -14], [-72, -36], [-93, -34]] },
  // El patio frente al Edificio B, entre la cocina y su entrada
  { color: "anden", puntos: [[-2, 42], [22, 42], [22, 66], [-2, 66]] },
  // Andadores
  { color: "anden", ancho: 4, puntos: [[13, 43], [13, -41]] },
  { color: "anden", ancho: 4, puntos: [[20, 55.5], [25, 55.5]] },
  // El frente largo del Edificio B y su segunda entrada
  { color: "anden", ancho: 5, puntos: [[3, 39.5], [80, 39.5]] },
  { color: "anden", ancho: 3.5, puntos: [[71.5, 40], [71.5, 44]] },
  // La segunda entrada del Edificio A
  { color: "anden", ancho: 3.5, puntos: [[-4.5, -22], [13, -22]] },
  { color: "anden", ancho: 4, puntos: [[-63, -8], [-52, -8]] },
  { color: "anden", ancho: 8, puntos: [[19, -42], [19, -68]] },
  { color: "anden", ancho: 3, puntos: [[13, -39], [-4, -39], [-4, -41]] },
];

const CANCHAS: { tipo: "basquet" | "voleibol"; u: number; v: number; largo: number; ancho: number }[] = [
  { tipo: "basquet", u: -52, v: -30, largo: 31, ancho: 16 },
  { tipo: "voleibol", u: -13, v: -31, largo: 21, ancho: 11 },
];

/** Setos rojos a los lados de las entradas de los Edificios A y B */
const SETOS: [UV, UV][] = [
  [[-63, -5.4], [-52, -5.4]],
  [[-63, -10.6], [-52, -10.6]],
  [[15.5, 52.8], [23, 52.8]],
  [[15.5, 58.2], [23, 58.2]],
];

export const MAQUETA = {
  origen: ORIGEN,
  giro: GIRO,
  edificios: EDIFICIOS,
  suelo: SUELO,
  canchas: CANCHAS,
  setos: SETOS,
};
