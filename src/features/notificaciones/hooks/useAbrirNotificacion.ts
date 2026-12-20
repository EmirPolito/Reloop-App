import { useCallback } from "react";

import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { notificationTarget } from "../logica/reglasNotificaciones";
import { useNotificationActions } from "../logica/ProveedorNotificaciones";
import type { AppNotification } from "../logica/tipos";

/** Abre una notificación: la marca como leída y navega a lo que la originó. */
export function useAbrirNotificacion() {
  const { markRead } = useNotificationActions();
  const { openUserProfile, openProduct, openThread, openMap } = useNavegacion();

  return useCallback(
    (notification: AppNotification) => {
      if (!notification.read) markRead(notification.id);
      const target = notificationTarget(notification);
      if (!target) return;
      if (target.screen === "user") openUserProfile(target.id);
      else if (target.screen === "product") openProduct(target.id);
      else if (target.screen === "mapa") openMap();
      else openThread(target.id);
    },
    [markRead, openUserProfile, openProduct, openThread, openMap],
  );
}
