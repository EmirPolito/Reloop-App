import { useCallback } from "react";

import { useNotificar } from "@/features/notificaciones/hooks/useNotificar";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import {
  borrarEncuentro,
  cambiarEstadoEncuentro,
  pedirEncuentro,
} from "../logica/repositorioEncuentros";
import { otraPersona, transicionPermitida } from "../logica/reglasMapa";
import type { Encuentro, EstadoEncuentro, NuevoEncuentro } from "../logica/tiposMapa";

type MotivoAviso = "encuentroAceptado" | "encuentroRechazado" | "encuentroCancelado";

const AVISO_POR_ESTADO: Partial<Record<EstadoEncuentro, MotivoAviso>> = {
  aceptado: "encuentroAceptado",
  rechazado: "encuentroRechazado",
  cancelado: "encuentroCancelado",
};

/** Lo que admite el nombre del producto en una notificación */
const LARGO_AVISO = 40;

/** Un encuentro terminado no se guarda: se borra poco después para no dejar historial */
const BORRAR_TERMINADO_MS = 6000;

/**
 * Lo que pueden hacer comprador y vendedor con un encuentro. Cada acción avisa a la otra
 * persona con una notificación; nada ocurre solo: el vendedor tiene que aceptar.
 */
export function useAccionesEncuentro() {
  const { uid } = useSessionUser();
  const notificar = useNotificar();

  const pedir = useCallback(
    async (nuevo: NuevoEncuentro): Promise<boolean> => {
      try {
        const encuentroId = await pedirEncuentro(uid, nuevo);
        notificar(nuevo.vendedorId, {
          type: "encuentro",
          encuentroId,
          productId: nuevo.productId,
          productName: nuevo.productName.slice(0, LARGO_AVISO),
        });
        return true;
      } catch (error) {
        console.warn("No se pudo pedir el encuentro.", describeFirestoreError(error));
        return false;
      }
    },
    [uid, notificar],
  );

  const cambiar = useCallback(
    async (encuentro: Encuentro, estado: EstadoEncuentro): Promise<boolean> => {
      if (!transicionPermitida(encuentro, estado, uid)) return false;
      try {
        await cambiarEstadoEncuentro(encuentro.id, estado);
        if (estado !== "aceptado") {
          setTimeout(() => {
            borrarEncuentro(encuentro.id).catch(() => {});
          }, BORRAR_TERMINADO_MS);
        }
        const aviso = AVISO_POR_ESTADO[estado];
        if (aviso) {
          notificar(otraPersona(encuentro, uid), {
            type: aviso,
            encuentroId: encuentro.id,
            productId: encuentro.productId,
            productName: encuentro.productName.slice(0, LARGO_AVISO),
          });
        }
        return true;
      } catch (error) {
        console.warn("No se pudo actualizar el encuentro.", describeFirestoreError(error));
        return false;
      }
    },
    [uid, notificar],
  );

  const aceptar = useCallback(
    (encuentro: Encuentro) => cambiar(encuentro, "aceptado"),
    [cambiar],
  );
  const rechazar = useCallback(
    (encuentro: Encuentro) => cambiar(encuentro, "rechazado"),
    [cambiar],
  );
  /** Retira la solicitud (comprador) o cancela el encuentro ya aceptado (cualquiera) */
  const cancelar = useCallback(
    (encuentro: Encuentro) => cambiar(encuentro, "cancelado"),
    [cambiar],
  );
  const terminar = useCallback(
    (encuentro: Encuentro) => cambiar(encuentro, "finalizado"),
    [cambiar],
  );
  return { pedir, aceptar, rechazar, cancelar, terminar };
}
