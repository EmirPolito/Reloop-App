import { useEffect, type RefObject } from "react";

import { distanciaMetros, type Coordenada } from "../logica/geometria";
import type { ControlMapa } from "../logica/tiposVista";

/**
 * Mantiene a las dos personas a la vista, entre los botones y la tarjeta: al cambiar de `etapa`
 * (o el alto de la tarjeta) y cada vez que la distancia entre ellas baja o sube a la mitad o al
 * doble. Entre medio, el mapa se queda donde lo deje quien lo usa.
 */
export function useEncuadre(
  control: RefObject<ControlMapa | null>,
  a: Coordenada | null,
  b: Coordenada | null,
  etapa: string | null,
  altoTarjeta: number,
) {
  const nivel = a && b ? Math.round(Math.log2(Math.max(distanciaMetros(a, b), 8))) : null;
  useEffect(() => {
    if (etapa && a && b) control.current?.encuadrar([a, b]);
    // `a` y `b` cambian en cada paso; `nivel` dice cuándo importa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [etapa, nivel, altoTarjeta]);
}
