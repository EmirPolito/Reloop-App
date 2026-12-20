import { Image } from "expo-image";
import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import {
  IconoNotificacion,
  IconoNotificacionRellena,
} from "@/components/ui/IconoNotificacion";
import { Text } from "@/components/ui/Texto";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { unreadBadgeLabel } from "@/features/notificaciones/logica/reglasNotificaciones";
import { useNotifications } from "@/features/notificaciones/logica/ProveedorNotificaciones";
import { coloresInicio } from "./estilos";

/** Separación con el borde de arriba de lo que queda fijo (la usa la búsqueda) */
export const MARGEN_FIJO = 8;
/** El logo de siempre (el de Verificar correo): letras blancas que se tiñen según el tema */
const LOGO = require("@/assets/images/auth/logo.png");
const LADO_BOTON = 44;
/** Alto de la fila del logo y la campana (sin la barra de estado) */
export const ALTO_CABECERA = 56;
/** Scroll en el que termina la transición del header */
const TRAMO = 60;
/** Tamaño del logo y de la campana ya con scroll */
const ESCALA_LOGO = 0.84;
const ESCALA_CAMPANA = 0.9;

/**
 * Arriba del inicio, siempre a la vista: el logo a la izquierda y la campana a la derecha.
 * El contenido pasa por debajo. Al hacer scroll, el logo y la campana se achican un poco;
 * sigue al dedo (no se dispara con una animación aparte), así no hay saltos ni parpadeos.
 */
export const CabeceraInicio = memo(function CabeceraInicio({
  scrollY,
  arriba,
}: {
  scrollY: SharedValue<number>;
  /** Alto de la barra de estado */
  arriba: number;
}) {
  const { isDark } = useAppTheme();
  const c = coloresInicio(isDark);
  const avance = (y: number) => {
    "worklet";
    return interpolate(y, [0, TRAMO], [0, 1], Extrapolation.CLAMP);
  };
  const estiloLogo = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - ESCALA_LOGO) * avance(scrollY.get()) }],
  }));
  const estiloCampana = useAnimatedStyle(() => ({
    transform: [{ scale: 1 - (1 - ESCALA_CAMPANA) * avance(scrollY.get()) }],
  }));
  const { openNotifications } = useNavegacion();
  const { unreadCount } = useNotifications();
  const Campana =
    unreadCount > 0 ? IconoNotificacionRellena : IconoNotificacion;

  return (
    <View
      style={[
        styles.cabecera,
        { paddingTop: arriba, height: arriba + ALTO_CABECERA },
        { backgroundColor: c.arriba },
      ]}
    >
      <View style={styles.barra}>
        <Animated.View style={[styles.logoCaja, estiloLogo]}>
          <Image
            accessibilityLabel="Logo de ReLoop"
            source={LOGO}
            contentFit="contain"
            tintColor={c.texto}
            transition={0}
            style={styles.logo}
          />
        </Animated.View>
        <Animated.View style={estiloCampana}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={
              unreadCount > 0
                ? `Notificaciones, ${unreadCount} sin leer`
                : "Notificaciones"
            }
            onPress={openNotifications}
            scaleTo={0.9}
            hitSlop={6}
            style={[styles.boton, { backgroundColor: c.campo }]}
          >
            <Campana size={24} color={c.texto} />
            {unreadCount > 0 ? (
              <View style={[styles.contador, { borderColor: c.arriba }]}>
                <Text style={styles.contadorTexto}>
                  {unreadBadgeLabel(unreadCount)}
                </Text>
              </View>
            ) : null}
          </PressableScale>
        </Animated.View>
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Fija arriba, de orilla a orilla, encima de la lista
  cabecera: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
  },
  barra: {
    flex: 1,
    width: "100%",
    maxWidth: 760,
    alignSelf: "center",
    paddingHorizontal: 16,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  // Proporción del PNG del logo (con su aire alrededor)
  logo: { width: 76, height: 38 },
  // Se achica desde su orilla izquierda, sin despegarse del margen
  logoCaja: { marginLeft: -4, transformOrigin: "left center" },
  boton: {
    width: LADO_BOTON,
    height: LADO_BOTON,
    borderRadius: LADO_BOTON / 2,
    alignItems: "center",
    justifyContent: "center",
  },
  contador: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 19,
    height: 19,
    paddingHorizontal: 4,
    borderRadius: 10,
    borderWidth: 2,
    backgroundColor: "#FF3366",
    alignItems: "center",
    justifyContent: "center",
  },
  contadorTexto: {
    color: "#FFFFFF",
    fontSize: 10,
    fontFamily: "Inter_600SemiBold",
  },
});
