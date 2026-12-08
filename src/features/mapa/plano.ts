/**
 * Qué hay en el campus y dónde. OpenStreetMap casi no tiene nada de aquí: los contornos de los
 * edificios son de Overture Maps; lo demás se revisó contra la foto aérea, Google Maps y el
 * croquis de quien estudia ahí. Puntos [longitud, latitud] reales. Lo dibuja `estiloCampus.ts`.
 *
 * Para que quepan muchas personas, el mapa "abre" las distancias (`APERTURA`): los edificios,
 * canchas y estacionamientos crecen poco (`TAMANO`) y sobre todo se separan; los caminos, el monte y las
 * personas se mueven en la misma proporción, así cada quien sigue junto a lo que tiene al lado.
 */
export type Punto = [number, number];

export const APERTURA = { origen: [-94.4019, 18.0478] as Punto, factor: 1.6 };

/** Dónde se dibuja un punto real */
function abrir([lng, lat]: Punto): Punto {
  const { origen, factor } = APERTURA;
  return [origen[0] + (lng - origen[0]) * factor, origen[1] + (lat - origen[1]) * factor];
}

const abiertos = (puntos: Punto[]) => puntos.map(abrir);

function centroDe(puntos: Punto[]): Punto {
  return [
    puntos.reduce((suma, p) => suma + p[0], 0) / puntos.length,
    puntos.reduce((suma, p) => suma + p[1], 0) / puntos.length,
  ];
}

/** Se dibujan algo más grandes que en la realidad, para que se reconozcan y quepa su nombre */
const TAMANO = 1.25;

/** Mueve una figura entera, sin deformarla, a donde le toca a su centro (o al de `grupo`) */
function mover(puntos: Punto[], grupo: Punto[] = puntos): Punto[] {
  const centro = centroDe(grupo);
  const nuevo = abrir(centro);
  return puntos.map(([lng, lat]) => [nuevo[0] + (lng - centro[0]) * TAMANO, nuevo[1] + (lat - centro[1]) * TAMANO]);
}

const rectangulo = ([oeste, sur]: Punto, [este, norte]: Punto): Punto[] => [
  [oeste, sur], [este, sur], [este, norte], [oeste, norte],
];

const QUIMICA: Punto[] = [[-94.401897, 18.047312], [-94.401489, 18.047292], [-94.401473, 18.047527], [-94.401886, 18.047547]];

const EDIFICIOS: { nombre: string; planta: Punto[] }[] = [
  { nombre: "CIC · FabLab", planta: [[-94.403136, 18.047613], [-94.402744, 18.047751], [-94.40283, 18.047975], [-94.403222, 18.047838]] },
  { nombre: "Edificio A", planta: [[-94.402074, 18.047751], [-94.401596, 18.04772], [-94.40158, 18.04793], [-94.402063, 18.047955]] },
  { nombre: "Edificio B", planta: [[-94.401323, 18.048256], [-94.400845, 18.048241], [-94.400834, 18.048455], [-94.401317, 18.04847]] },
  { nombre: "Biblioteca", planta: [[-94.401349, 18.04794], [-94.400974, 18.047924], [-94.400963, 18.048174], [-94.401339, 18.04819]] },
  { nombre: "Gastronomía", planta: rectangulo([-94.40169, 18.048035], [-94.40154, 18.048215]) },
  { nombre: "Química", planta: QUIMICA },
];

/** Se mueven junto con Química y no llevan nombre */
const ANEXOS: Punto[][] = [
  [[-94.40172, 18.04721], [-94.401602, 18.047205], [-94.401602, 18.047272], [-94.401714, 18.047277]],
  [[-94.40158, 18.047205], [-94.401403, 18.047195], [-94.401398, 18.047261], [-94.401575, 18.047272]],
];

const ESTACIONAMIENTOS: Punto[][] = [
  [
    [-94.402341, 18.048266], [-94.40188, 18.048433], [-94.401745, 18.048325], [-94.401745, 18.048],
    [-94.40199, 18.047986], [-94.402201, 18.047885], [-94.402341, 18.04793],
  ],
  [
    [-94.40285, 18.048136], [-94.402552, 18.048206], [-94.402446, 18.047828],
    [-94.402727, 18.047741], [-94.402815, 18.047951],
  ],
];

/** Las dos canchas van juntas, justo debajo del Edificio A */
const BASQUET = rectangulo([-94.402085, 18.047599], [-94.401829, 18.047736]);
const VOLEIBOL = rectangulo([-94.401779, 18.04762], [-94.401599, 18.047715]);
const CANCHAS = [...BASQUET, ...VOLEIBOL];

export const PLANO = {
  edificios: [
    ...EDIFICIOS.map((e) => ({ nombre: e.nombre, planta: mover(e.planta) })),
    ...ANEXOS.map((planta) => ({ nombre: "", planta: mover(planta, QUIMICA) })),
  ],
  canchas: [
    { nombre: "Básquet", planta: mover(BASQUET, CANCHAS) },
    { nombre: "Voleibol", planta: mover(VOLEIBOL, CANCHAS) },
  ],
  estacionamientos: ESTACIONAMIENTOS.map((e) => mover(e)),
  /** El monte que rodea la escuela y el césped de la explanada */
  verde: [
    [
      [-94.4046, 18.0471], [-94.4028, 18.04712], [-94.4022, 18.0471], [-94.4018, 18.04702],
      [-94.4013, 18.04704], [-94.40115, 18.0475], [-94.40092, 18.04785], [-94.40072, 18.0482],
      [-94.4006, 18.0486], [-94.4004, 18.04885], [-94.3978, 18.04885], [-94.3978, 18.043], [-94.4062, 18.043],
    ],
    [
      [-94.4062, 18.0471], [-94.40325, 18.04827], [-94.40255, 18.04852], [-94.4015, 18.04895],
      [-94.4004, 18.0494], [-94.3978, 18.0505], [-94.3978, 18.054], [-94.4062, 18.054],
    ],
    [
      [-94.402745, 18.047741], [-94.402481, 18.047723], [-94.402551, 18.047303],
      [-94.403183, 18.047233], [-94.403254, 18.047548], [-94.403148, 18.047583],
    ],
  ].map((v) => abiertos(v as Punto[])),
  /** `ancho` en metros */
  calles: [
    {
      nombre: "Carr. A Paso Nuevo",
      ancho: 13,
      puntos: [
        [-94.4062, 18.047], [-94.403254, 18.048126], [-94.402552, 18.048378],
        [-94.401499, 18.048809], [-94.4004, 18.049255], [-94.3978, 18.0503],
      ],
    },
    {
      nombre: "Acceso principal",
      ancho: 9,
      puntos: [[-94.402453, 18.048415], [-94.402383, 18.048126], [-94.402341, 18.048021], [-94.402285, 18.04788], [-94.402303, 18.047782]],
    },
    {
      nombre: "Andador central",
      ancho: 7,
      puntos: [[-94.401453, 18.048253], [-94.401489, 18.047688], [-94.401481, 18.047545], [-94.40168, 18.04754], [-94.40168, 18.04745]],
    },
    {
      nombre: "Andador norte",
      ancho: 7,
      puntos: [[-94.401745, 18.048255], [-94.401453, 18.048253], [-94.401083, 18.048235], [-94.401083, 18.048356]],
    },
    { nombre: "", ancho: 5, puntos: [[-94.401453, 18.04813], [-94.401545, 18.04813]] },
    { nombre: "", ancho: 5, puntos: [[-94.401465, 18.048065], [-94.40122, 18.048065]] },
    {
      nombre: "Andador de canchas",
      ancho: 7,
      puntos: [[-94.401489, 18.04775], [-94.402092, 18.04775], [-94.402092, 18.04787]],
    },
    {
      nombre: "Andador al CIC",
      ancho: 7,
      puntos: [[-94.402092, 18.04787], [-94.402189, 18.047839], [-94.402303, 18.047782], [-94.4029, 18.04776]],
    },
  ].map((c) => ({ ...c, puntos: abiertos(c.puntos as Punto[]) })),
  entrada: abrir([-94.40244, 18.04835]),
};
