import { useState } from "react";

import type { Coordenada } from "../logica/geometria";

/**
 * La posición actual o, si la señal se pierde un momento, la última que hubo durante el mismo
 * encuentro (`clave`): así la línea entre los dos no desaparece antes de verse.
 */
export function useUltimaPosicion(clave: string | null, actual: Coordenada | null): Coordenada | null {
  const [guardada, setGuardada] = useState<{ clave: string; coordenada: Coordenada } | null>(null);
  if (clave && actual && (guardada?.clave !== clave || guardada.coordenada !== actual)) {
    setGuardada({ clave, coordenada: actual });
  }
  return actual ?? (guardada && guardada.clave === clave ? guardada.coordenada : null);
}
