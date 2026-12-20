import { StyleSheet, View } from "react-native";

import {
  ChatActivoIcon,
  CorazonActivoIcon,
  type IconProps,
} from "@/components/iconos/iconosBarraPerfil";
import { UserAvatar } from "@/components/ui/AvatarUsuario";
import { usePerfilDe } from "@/features/perfil/hooks/usePerfilDe";
import { IconoMapa } from "@/features/mapa/components/IconoMapa";
import { IconoMensaje } from "@/components/iconos/iconosApp";
import { IconoEstrella } from "@/components/iconos/iconosPublicacion";
import { useIsPremium } from "@/features/premium/hooks/useMembresia";
import type { ComponentType } from "react";
import type { AppNotification, NotificationType } from "../logica/tipos";

/** Icono y color del círculo de cada tipo que no es "te empezó a seguir" (fondo del color, icono blanco). */
const ICONOS: Record<
  Exclude<NotificationType, "seguidor">,
  { Icono: ComponentType<IconProps>; color: string }
> = {
  favorito: { Icono: CorazonActivoIcon, color: "#FF3D63" },
  comentario: { Icono: ChatActivoIcon, color: "#2F6BFF" },
  mensaje: { Icono: IconoMensaje, color: "#10B981" },
  resena: { Icono: IconoEstrella, color: "#F5A524" },
  encuentro: { Icono: IconoMapa, color: "#F59E0B" },
  encuentroAceptado: { Icono: IconoMapa, color: "#10B981" },
  encuentroRechazado: { Icono: IconoMapa, color: "#EF4444" },
  encuentroCancelado: { Icono: IconoMapa, color: "#EF4444" },
};

/** El icono ocupa algo más de la mitad del círculo */
const PROPORCION_ICONO = 0.62;

/**
 * Lo que va a la izquierda de una notificación (en el banner y en la lista): el avatar de
 * la persona si empezó a seguirte (su foto o avatar de ahora, con sus iniciales mientras
 * llega) y, para el resto, un icono dentro de un círculo. La insignia Premium de quien la
 * provocó solo se ve en el avatar, nunca sobre el círculo con icono.
 */
export function AvatarNotificacion({
  notification,
  size,
}: {
  notification: AppNotification;
  size: number;
}) {
  const perfil = usePerfilDe(notification.actorId) ?? null;
  const premium = useIsPremium(notification.actorId);

  if (notification.type !== "seguidor") {
    const { Icono, color } = ICONOS[notification.type];
    return (
      <View
        style={[
          styles.centrado,
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            // Fondo fuerte (el color del tipo) con el icono blanco
            backgroundColor: color,
          },
        ]}
      >
        <Icono size={size * PROPORCION_ICONO} color="#FFFFFF" />
      </View>
    );
  }

  return (
    <UserAvatar
      photo={perfil ? perfil.photo : notification.actorPhoto}
      orb={perfil ? perfil.orb : notification.actorOrb}
      name={perfil?.name ?? notification.actorName}
      size={size}
      premium={premium}
    />
  );
}

const styles = StyleSheet.create({
  centrado: { alignItems: "center", justifyContent: "center" },
});
