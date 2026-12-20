import { useEffect } from "react";

import type { Coordenada } from "../logica/geometria";
import { useRuta } from "../hooks/useRuta";
import { usePosicionDelOtro } from "../hooks/useUbicacionesCampus";
import { useUltimaPosicion } from "../hooks/useUltimaPosicion";
import type { Ruta } from "../logica/ruta";
import type { Encuentro } from "../logica/tiposMapa";

export interface Seguimiento {
  coordenada: Coordenada | null;
  ruta: Ruta | null;
  /** Dejó de mandar su posición: se ve la última */
  sinSenal: boolean;
}

/** Sigue a la otra persona de un encuentro, sin dibujar nada: se monta uno por cada encuentro abierto */
export function SeguimientoEncuentro({
  encuentro,
  otroUid,
  desde,
  vista,
  onCambio,
}: {
  encuentro: Encuentro;
  otroUid: string;
  /** Mi posición */
  desde: Coordenada | null;
  /** Dónde se le ve en el mapa, mientras no comparta su posición en el encuentro */
  vista: Coordenada | null;
  onCambio: (uid: string, seguimiento: Seguimiento | null) => void;
}) {
  const compartida = usePosicionDelOtro(encuentro.estado === "aceptado" ? encuentro.id : null, otroUid);
  const senal = compartida?.coordenada ?? vista;
  const coordenada = useUltimaPosicion(encuentro.id, senal);
  const ruta = useRuta(desde, coordenada);
  const sinSenal = senal === null;

  useEffect(() => {
    onCambio(otroUid, { coordenada, ruta, sinSenal });
  }, [onCambio, otroUid, coordenada, ruta, sinSenal]);
  useEffect(() => () => onCambio(otroUid, null), [onCambio, otroUid]);

  return null;
}
