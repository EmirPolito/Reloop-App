import { useEffect, useMemo, useState } from "react";

import { describeFirestoreError } from "@/lib/valoresFirestore";
import { subscribeUbicaciones } from "../logica/repositorioMapa";
import { subscribePosicionesEncuentro } from "../logica/repositorioEncuentros";
import { estaEnCampus } from "../logica/campus";
import { ubicacionVigente } from "../logica/reglasMapa";
import type { UbicacionVisible } from "../logica/tiposMapa";

/** Reloj que avanza cada `cadaMs`: así lo caducado desaparece sin esperar a otro dato */
function useReloj(cadaMs: number): number {
  const [ahora, setAhora] = useState(() => Date.now());
  useEffect(() => {
    const temporizador = setInterval(() => setAhora(Date.now()), cadaMs);
    return () => clearInterval(temporizador);
  }, [cadaMs]);
  return ahora;
}

/**
 * Las personas visibles ahora en el campus, en tiempo real. Se descartan las posiciones
 * viejas (cerraron la app o perdieron señal), las fuera del campus y la propia.
 */
export function useUbicacionesCampus(
  uid: string,
  activo: boolean,
): { personas: UbicacionVisible[]; error: boolean } {
  const [leidas, setLeidas] = useState<UbicacionVisible[]>([]);
  const [error, setError] = useState(false);
  const ahora = useReloj(15_000);

  useEffect(() => {
    if (!activo) return;
    return subscribeUbicaciones(
      (ubicaciones) => {
        setError(false);
        setLeidas(ubicaciones);
      },
      (fallo) => {
        console.warn("No se pudo leer el mapa.", describeFirestoreError(fallo));
        setError(true);
      },
    );
  }, [activo]);

  const personas = useMemo(
    () =>
      activo
        ? leidas.filter(
            (item) =>
              item.uid !== uid &&
              ubicacionVigente(item, ahora) &&
              estaEnCampus(item.coordenada),
          )
        : [],
    [activo, leidas, uid, ahora],
  );
  return { personas, error };
}

/** La posición de la otra persona durante un encuentro aceptado */
export function usePosicionDelOtro(
  encuentroId: string | null,
  otroUid: string | null,
): UbicacionVisible | null {
  const [leidas, setLeidas] = useState<{ id: string; lista: UbicacionVisible[] } | null>(null);
  const ahora = useReloj(10_000);

  useEffect(() => {
    if (!encuentroId) return;
    return subscribePosicionesEncuentro(
      encuentroId,
      (lista) => setLeidas({ id: encuentroId, lista }),
      (fallo) =>
        console.warn("No se pudo leer el encuentro.", describeFirestoreError(fallo)),
    );
  }, [encuentroId]);

  if (!encuentroId || !otroUid || leidas?.id !== encuentroId) return null;
  const posicion = leidas.lista.find((item) => item.uid === otroUid) ?? null;
  return posicion && ubicacionVigente(posicion, ahora) ? posicion : null;
}
