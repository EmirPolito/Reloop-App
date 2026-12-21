import { useEffect, useMemo, useState } from "react";

import type { Coordenada } from "../logica/geometria";
import { ajustarRuta, calcularRuta, rutaRecta, type Ruta } from "../logica/ruta";
import { rutaCampus } from "../logica/rutaCampus";

/** ~11 m: la ruta se vuelve a pedir solo cuando alguno de los extremos se movió más que esto */
function clave(punto: Coordenada): string {
  return `${punto.latitude.toFixed(4)},${punto.longitude.toFixed(4)}`;
}

/**
 * Ruta a pie entre dos puntos. En el campus se calcula aquí mismo, por sus andadores; fuera, se
 * pide al servicio de calles. Mientras llega la real se muestra la línea recta (con su
 * distancia exacta) y, si el servicio no responde, esa se queda con `aproximada`. Al caminar, la
 * real se va recortando; solo se pide otra si alguno se sale del camino.
 */
export function useRuta(
  desde: Coordenada | null,
  hasta: Coordenada | null,
): Ruta | null {
  const [calculada, setCalculada] = useState<Ruta | null>(null);
  const claveCompleta = desde && hasta ? `${clave(desde)}|${clave(hasta)}` : null;

  const ajustada = useMemo(
    () =>
      (desde && hasta ? rutaCampus(desde, hasta) : null) ??
      (calculada && !calculada.aproximada && desde && hasta
        ? ajustarRuta(calculada, desde, hasta)
        : null),
    [calculada, desde, hasta],
  );
  const hacePedir = claveCompleta !== null && ajustada === null;

  useEffect(() => {
    if (!desde || !hasta || !hacePedir) return;
    let vigente = true;
    // Un momento de espera: si la persona camina, no se pide una ruta por cada paso
    const espera = setTimeout(() => {
      calcularRuta(desde, hasta).then((ruta) => {
        if (vigente) setCalculada(ruta);
      });
    }, 700);
    return () => {
      vigente = false;
      clearTimeout(espera);
    };
    // `desde`/`hasta` cambian en cada lectura; `claveCompleta` dice cuándo importa
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [claveCompleta, hacePedir]);

  return useMemo(
    () => ajustada ?? (desde && hasta ? rutaRecta(desde, hasta) : null),
    [ajustada, desde, hasta],
  );
}
