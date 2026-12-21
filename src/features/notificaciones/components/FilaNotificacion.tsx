import { Ionicons } from "@expo/vector-icons";
import { StyleSheet, View } from "react-native";

import { PressableSuave } from "@/components/PresionableSuave";
import { Disolvible, type Disolvedor } from "@/components/ui/Disolvible";
import {
  fondoCristalSuave,
  RADIO_TARJETA_CRISTAL,
} from "@/components/ui/cristalSuave";
import { coloresCristal } from "@/components/ui/PildoraCristal";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import {
  formatNotificationTime,
  notificationMessage,
  notificationTitle,
} from "../logica/reglasNotificaciones";
import type { AppNotification } from "../logica/tipos";
import { AvatarNotificacion } from "./AvatarNotificacion";

const COLOR_PUNTO = "#1C77FF";
/** Punto de una notificación ya leída: un gris casi blanco (neutral-100) */
const COLOR_PUNTO_LEIDO = "#ECECEE";
/** Círculo (avatar o icono) de la izquierda */
const LADO_LEADING = 50;

/**
 * Tarjeta de una notificación en la lista. A la izquierda el avatar o el icono; en medio el
 * título arriba y la descripción debajo; a la derecha la hora y, debajo de ella, un punto
 * azul: fuerte mientras no se ha leído y opaco cuando ya se leyó.
 */
export function FilaNotificacion({
  notification,
  now,
  onPress,
  onLongPress,
  seleccionando = false,
  marcada = false,
  registrar,
}: {
  notification: AppNotification;
  /** Momento contra el que se calcula la antigüedad */
  now: number;
  onPress: (notification: AppNotification) => void;
  /** Toque largo: empieza a seleccionar para eliminar */
  onLongPress?: (notification: AppNotification) => void;
  /** Modo de selección: el toque marca o desmarca la notificación */
  seleccionando?: boolean;
  marcada?: boolean;
  /** La pantalla guarda cómo disolver esta tarjeta (y la quita al desmontarse) */
  registrar?: (id: string, disolvedor: Disolvedor | null) => void;
}) {
  const { isDark } = useAppTheme();
  const message = notificationMessage(notification);
  const time = formatNotificationTime(notification.createdAt, now);

  return (
    // El margen va en el envoltorio (ver Disolvible)
    <Disolvible
      id={notification.id}
      registrar={registrar}
      margenInferior={0}
    >
      <PressableSuave
        accessibilityRole="button"
        accessibilityLabel={`${notificationTitle(notification)}. ${notification.actorName} ${message}, ${time}${notification.read ? "" : ", sin leer"}`}
        accessibilityState={seleccionando ? { selected: marcada } : undefined}
        onPress={() => onPress(notification)}
        onLongPress={onLongPress ? () => onLongPress(notification) : undefined}
        style={[
          styles.tarjeta,
          // El mismo cristal que la tarjeta de los chats, sin sombra: la separa del
          // fondo blanco un contorno fino
          {
            backgroundColor: fondoCristalSuave(isDark),
            borderColor: bordeTarjeta(isDark),
          },
        ]}
      >
        {seleccionando ? (
          <View
            style={[
              styles.check,
              marcada
                ? { backgroundColor: COLOR_PUNTO, borderColor: COLOR_PUNTO }
                : { borderColor: isDark ? "#64748B" : "#C4C4CA" },
            ]}
          >
            {marcada ? (
              <Ionicons name="checkmark" size={16} color="#FFFFFF" />
            ) : null}
          </View>
        ) : null}
        <AvatarNotificacion notification={notification} size={LADO_LEADING} />

        <View style={styles.textos}>
          <Text
            numberOfLines={1}
            style={[styles.titulo, { color: isDark ? "#F1F5F9" : "#101010" }]}
          >
            {notificationTitle(notification)}
          </Text>
          <Text
            numberOfLines={2}
            style={[styles.descripcion, { color: isDark ? "#94A3B8" : "#6B6B70" }]}
          >
            {notification.actorName} {message}
          </Text>
        </View>

        <View style={styles.derecha}>
          <Text
            style={[styles.tiempo, { color: isDark ? "#94A3B8" : "#8A8A8F" }]}
          >
            {time}
          </Text>
          <View
            style={[
              styles.punto,
              notification.read && {
                backgroundColor: isDark ? "#ffffff26" : COLOR_PUNTO_LEIDO,
              },
            ]}
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
          />
        </View>
      </PressableSuave>
    </Disolvible>
  );
}

/** Contorno de las tarjetas: gris muy claro, que se note apenas sobre el blanco */
export function bordeTarjeta(isDark: boolean) {
  return isDark ? coloresCristal(isDark).borde : "#E9EBEF";
}

const styles = StyleSheet.create({
  tarjeta: {
    flexDirection: "row",
    alignItems: "center",
    gap: 11,
    padding: 12,
    borderWidth: 1,
    borderRadius: RADIO_TARJETA_CRISTAL,
  },
  check: {
    width: 24,
    height: 24,
    borderRadius: 12,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { flex: 1, minWidth: 0, gap: 3 },
  titulo: { fontFamily: "Inter_600SemiBold", fontSize: 15 },
  descripcion: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    lineHeight: 18,
  },
  // Un poco más abajo y hacia la izquierda que el borde de la tarjeta
  derecha: {
    alignItems: "flex-end",
    gap: 9,
    alignSelf: "stretch",
    paddingTop: 10,
    marginRight: 4,
  },
  tiempo: { fontFamily: "Inter_500Medium", fontSize: 11.5 },
  punto: {
    width: 9,
    height: 9,
    borderRadius: 5,
    backgroundColor: COLOR_PUNTO,
  },
});
