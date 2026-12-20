import { useState } from "react";

import { tocarEntrega, type SeleccionEntregas } from "../logica/reglasMapa";

/**
 * Con quiénes se está viendo la ruta (una o varias entregas) y de quién es el panel. `ids` son
 * las personas con un encuentro abierto; sin nada elegido se ve la primera.
 */
export function useEntregas(ids: readonly string[]) {
  const [seleccion, setSeleccion] = useState<SeleccionEntregas>({ elegidas: [], enPanel: null });
  const vivas = seleccion.elegidas.filter((id) => ids.includes(id));
  const elegidas = vivas.length > 0 ? vivas : ids.slice(0, 1);
  const enPanel =
    seleccion.enPanel !== null && elegidas.includes(seleccion.enPanel) ? seleccion.enPanel : (elegidas[0] ?? null);
  const tocar = (id: string) => setSeleccion(tocarEntrega({ elegidas, enPanel }, id));
  return { elegidas, enPanel, tocar };
}
