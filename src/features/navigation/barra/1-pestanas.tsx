import { memo, type ComponentType } from "react";
import { View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useDerivedValue,
  type SharedValue,
} from "react-native-reanimated";

import { NavigationIcon } from "@/components/iconos/iconosBarraPerfil";
import type { Tab } from "@/features/navigation/logica/rutas";
import {
  IconoChatLinea,
  IconoInicioLinea,
} from "@/components/iconos/iconosApp";
import {
  IconoNotificacion,
  IconoNotificacionRellena,
} from "@/components/ui/IconoNotificacion";
import type { IconName } from "@/constants/iconos";
import { IconoMapaPlegado } from "@/features/mapa/components/IconoMapa";
import { IconoMapaNav } from "@/features/mapa/components/IconoMapaNav";
import { TAMANO_ICONO, type Estilos } from "./estilos";

/** Un hueco de la cápsula: una pestaña, el mapa o la campana (abren su pantalla, no son pestañas) */
export type IdPestana = Tab | "mapa" | "notificaciones";

interface Pestana {
  id: IdPestana;
  label: string;
  icon: IconName;
}

/** Los huecos de la cápsula, en orden (el mapa solo sale a quien lo tiene disponible) */
export const PESTANAS: Pestana[] = [
  { id: "home", label: "Inicio", icon: "home" },
  { id: "chats", label: "Chats", icon: "chat" },
  // A favoritos y al perfil se entra desde el header del inicio
  { id: "notificaciones", label: "Notificaciones", icon: "notifications" },
  { id: "mapa", label: "Mapa del campus", icon: "location" },
];

/** Icono de línea de cada pestaña cuando no está activa */
const ICONOS_LINEA: Partial<
  Record<IdPestana, ComponentType<{ size?: number; color?: string }>>
> = {
  home: IconoInicioLinea,
  chats: IconoChatLinea,
  notificaciones: IconoNotificacion,
};

const ACCION_ACTIVAR = [{ name: "activate" as const }];

/**
 * Una pestaña de la cápsula. No recibe toques: los gestos de la cápsula deciden cuál se tocó.
 * El icono relleno aparece a medida que la píldora llega a su hueco.
 */
export const BotonPestana = memo(function BotonPestana({
  tab,
  indice,
  selected,
  posicion,
  indicadorVisible,
  showBadge,
  mapaActivo,
  isDark,
  onPress,
  presionado,
  styles,
}: {
  tab: Pestana;
  indice: number;
  selected: boolean;
  /** Dónde está la píldora (en huecos, con decimales mientras se mueve) */
  posicion: SharedValue<number>;
  indicadorVisible: SharedValue<number>;
  showBadge: boolean;
  /** Apareces en el mapa: su icono parpadea en naranja */
  mapaActivo: boolean;
  isDark: boolean;
  /** Solo para lectores de pantalla */
  onPress: (tab: IdPestana) => void;
  /** El hueco que se está presionando (-1 si ninguno) */
  presionado: SharedValue<number>;
  styles: Estilos;
}) {
  const activo = useDerivedValue(
    () =>
      Math.max(0, 1 - Math.abs(posicion.get() - indice)) *
      indicadorVisible.get(),
  );

  const activeStyle = useAnimatedStyle(() => ({ opacity: activo.get() }));
  const inactiveStyle = useAnimatedStyle(() => ({ opacity: 1 - activo.get() }));

  // Micro-escala suave solo en los iconos al presionar
  const escalaStyle = useAnimatedStyle(() => ({
    transform: [{ scale: presionado.get() === indice ? 0.93 : 1 }],
  }));

  const colorInactivo = isDark ? "#A1A1AA" : "#52525B";
  const colorActivo = isDark ? "#ffffffff" : "#101010";
  const IconoLinea = ICONOS_LINEA[tab.id];

  return (
    <Animated.View
      accessible
      accessibilityRole="tab"
      accessibilityState={{ selected }}
      accessibilityLabel={
        tab.id === "mapa"
          ? `${tab.label}, ubicación ${mapaActivo ? "encendida" : "apagada"}${showBadge ? ", tienes una solicitud de encuentro" : ""}`
          : tab.label
      }
      accessibilityActions={ACCION_ACTIVAR}
      onAccessibilityAction={() => onPress(tab.id)}
      style={[styles.hueco, escalaStyle]}
    >
      <View style={styles.icono}>
        <Animated.View style={[styles.iconoCapa, inactiveStyle]}>
          {tab.id === "mapa" ? (
            <IconoMapaNav size={TAMANO_ICONO} activo={mapaActivo} />
          ) : IconoLinea ? (
            <IconoLinea size={TAMANO_ICONO} color={colorInactivo} />
          ) : (
            <NavigationIcon
              name={tab.icon}
              selected={false}
              size={TAMANO_ICONO}
              color={colorInactivo}
            />
          )}
        </Animated.View>
        <Animated.View style={[styles.iconoCapa, activeStyle]}>
          {tab.id === "notificaciones" ? (
            <IconoNotificacionRellena size={TAMANO_ICONO} color={colorActivo} />
          ) : tab.id === "mapa" ? (
            <IconoMapaPlegado size={TAMANO_ICONO} color={colorActivo} />
          ) : (
            <NavigationIcon
              name={tab.icon}
              selected
              size={TAMANO_ICONO}
              color={colorActivo}
            />
          )}
        </Animated.View>
        {showBadge ? <View style={styles.punto} /> : null}
      </View>
    </Animated.View>
  );
});
