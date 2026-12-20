import { useEffect } from "react";

import { useIntroTerminada } from "@/features/intro/EfectoEntrada";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { describeFirestoreError } from "@/lib/valoresFirestore";
import { useAbrirNotificacion } from "../hooks/useAbrirNotificacion";
import { notificacionDesdePush } from "../logica/mapeoNotificaciones";
import { escucharToquesPush, registrarDispositivo } from "./servicioPush";

/**
 * Va en el layout de la app (solo con sesión): apunta el teléfono para recibir push y abre lo
 * que se toque. No dibuja nada.
 */
export function ContenedorPush() {
  const { uid } = useSessionUser();
  const abrir = useAbrirNotificacion();
  const introTerminada = useIntroTerminada();

  useEffect(() => {
    if (!introTerminada) return;
    registrarDispositivo(uid).catch((error) =>
      console.warn(
        "No se pudo activar las notificaciones push.",
        describeFirestoreError(error),
      ),
    );
  }, [uid, introTerminada]);

  useEffect(() => {
    if (!introTerminada) return;
    return escucharToquesPush((datos) => {
      const notificacion = notificacionDesdePush(datos);
      if (notificacion) abrir(notificacion);
    });
  }, [introTerminada, abrir]);

  return null;
}
