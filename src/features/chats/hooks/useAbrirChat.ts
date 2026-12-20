import { useCallback, useRef } from "react";

import { conSalida } from "@/components/salidaModulo";
import type { Product } from "@/features/marketplace/logica/tipos";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useNotificar } from "@/features/notificaciones/hooks/useNotificar";
import { useProfile } from "@/features/perfil/logica/ProveedorPerfil";
import { useSessionUser } from "@/features/session/logica/ProveedorUsuarioSesion";
import { showAlert, showErrorAlert } from "@/utils/alertas";
import { openChat, type ChatParty } from "../logica/repositorioChats";

/**
 * Abre la conversación con otra persona: reutiliza el chat existente o crea uno nuevo
 * (con mensaje de interés si viene un producto) y navega a él.
 */
export function useAbrirChat() {
  const { uid } = useSessionUser();
  const { profile } = useProfile();
  const { openThread } = useNavegacion();
  const opening = useRef(false);
  const notify = useNotificar();

  return useCallback(
    async (
      other: ChatParty,
      product: Pick<Product, "id" | "name"> | null = null,
    ) => {
      if (other.id === uid) {
        showAlert(
          "Es tu publicación",
          "Quienes se interesen en ella te escribirán y verás sus mensajes en tus chats.",
        );
        return;
      }
      // Un segundo toque mientras se abre no debe apilar otra pantalla
      if (opening.current) return;
      opening.current = true;
      try {
        const { chatId, intro } = await openChat({
          me: { id: uid, name: profile.name },
          other,
          product,
        });
        if (intro) notify(other.id, { type: "mensaje", chatId, text: intro });
        // El módulo en pantalla sale con su animación y luego entra la conversación
        conSalida(() => openThread(chatId));
      } catch (error) {
        showErrorAlert("No se pudo abrir el chat", error);
      } finally {
        opening.current = false;
      }
    },
    [uid, profile.name, openThread, notify],
  );
}
