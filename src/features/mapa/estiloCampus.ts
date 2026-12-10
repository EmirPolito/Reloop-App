/**
 * El estilo del campus: solo el pasto. Los edificios, caminos y árboles los dibuja encima la
 * maqueta 3D (`capaMaqueta.ts`).
 */
/** El fondo del mapa; también se usa mientras carga, para que no parpadee */
export const FONDO_MAPA = { claro: "#9BCB7A", oscuro: "#4F6B46" } as const;

export function estiloCampus(modo: keyof typeof FONDO_MAPA) {
  return {
    version: 8,
    sources: {},
    layers: [{ id: "fondo", type: "background", paint: { "background-color": FONDO_MAPA[modo] } }],
  };
}
