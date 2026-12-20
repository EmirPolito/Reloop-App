import { Ionicons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { LinearGradient } from "expo-linear-gradient";
import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  ZoomIn,
} from "react-native-reanimated";

import { EASE_OUT_CUBIC } from "@/constants/animaciones";
import { INTER } from "@/features/perfil/editar/editarTema";
import { Text } from "@/components/ui/Texto";
import { AZUL_PEDIR, coloresPedido } from "../logica/colores";

/** Arcoíris suave del borde de la ola */
const ARCOIRIS = [
  "#FF6B8B",
  "#FFB86B",
  "#FFE66B",
  "#6BF2A5",
  "#11A8FF",
  "#A98BFF",
] as const;
/** Grosor del borde de luz y de su resplandor (a escala completa) */
const BORDE = 26;
const RESPLANDOR = 70;
const DURACION = 1600;
/** Lo que se queda "Pedido enviado" en pantalla antes de ir al chat */
const ESPERA = 2100;
const CURVA_OLA = Easing.bezier(0.45, 0, 0.2, 1);

/**
 * La ola de luz: nace en `origen` y crece como un círculo con borde de luz arcoíris hasta cubrir
 * a su contenedor (`ancho` × `alto`) con `fondo`. Al cubrirlo llama a `onFin`. Con "reducir
 * movimiento" no hay ola: cubre directo. La usan el drawer del pedido y la reseña del chat.
 */
export function OlaArcoiris({
  ancho,
  alto,
  origen,
  fondo,
  duracion = DURACION,
  onFin,
}: {
  ancho: number;
  alto: number;
  origen: { x: number; y: number };
  /** Lo que cubre la ola */
  fondo: string;
  duracion?: number;
  onFin?: () => void;
}) {
  const reducir = useReducedMotion();
  const progreso = useSharedValue(reducir ? 1 : 0);
  // Hasta la esquina más lejana: a escala 1 la ola cubre todo
  const radio = Math.max(
    Math.hypot(origen.x, origen.y),
    Math.hypot(ancho - origen.x, origen.y),
    Math.hypot(origen.x, alto - origen.y),
    Math.hypot(ancho - origen.x, alto - origen.y),
  );

  useEffect(() => {
    progreso.set(
      withTiming(1, { duration: reducir ? 0 : duracion, easing: CURVA_OLA }),
    );
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
      () => undefined,
    );
    if (!onFin) return;
    const t = setTimeout(onFin, reducir ? 0 : duracion);
    return () => clearTimeout(t);
    // Una sola vez al montarse
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const escala = useAnimatedStyle(() => ({
    transform: [{ scale: progreso.get() }],
  }));
  // El arcoíris se apaga al final: no queda rastro en los bordes
  const luz = useAnimatedStyle(() => ({
    transform: [{ scale: progreso.get() }],
    opacity: interpolate(progreso.get(), [0, 0.15, 0.8, 1], [0, 1, 0.9, 0]),
  }));

  // El resplandor, más tenue que el borde
  const resplandor = useAnimatedStyle(() => ({
    transform: [{ scale: progreso.get() }],
    opacity:
      0.35 * interpolate(progreso.get(), [0, 0.15, 0.8, 1], [0, 1, 0.9, 0]),
  }));

  const circulo = (r: number) => ({
    position: "absolute" as const,
    left: origen.x - r,
    top: origen.y - r,
    width: r * 2,
    height: r * 2,
    borderRadius: r,
    overflow: "hidden" as const,
  });

  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[circulo(radio + RESPLANDOR), resplandor]}>
        <LinearGradient
          colors={ARCOIRIS}
          start={{ x: 0, y: 1 }}
          end={{ x: 1, y: 0 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View style={[circulo(radio + BORDE), luz]}>
        <LinearGradient
          colors={ARCOIRIS}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={StyleSheet.absoluteFill}
        />
      </Animated.View>
      <Animated.View
        style={[circulo(radio), escala, { backgroundColor: fondo }]}
      />
    </View>
  );
}

/**
 * La ola de "Enviar" del drawer: nace en el centro del botón (`origen`), cubre el drawer y deja
 * ver "Pedido enviado". Al terminar llama a `onFin`.
 */
export function OlaEnviado({
  ancho,
  alto,
  origen,
  fondo,
  isDark,
  onFin,
}: {
  ancho: number;
  alto: number;
  origen: { x: number; y: number };
  /** Color de la card del drawer: lo que cubre la ola */
  fondo: string;
  isDark: boolean;
  onFin: () => void;
}) {
  const c = coloresPedido(isDark);
  const reducir = useReducedMotion();

  useEffect(() => {
    const t = setTimeout(onFin, (reducir ? 0 : DURACION) + ESPERA);
    return () => clearTimeout(t);
    // Una sola vez al montarse
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <View style={StyleSheet.absoluteFill}>
      <OlaArcoiris ancho={ancho} alto={alto} origen={origen} fondo={fondo} />

      <View
        accessibilityLiveRegion="polite"
        accessibilityLabel="Pedido enviado"
        style={[StyleSheet.absoluteFill, styles.centro]}
      >
        <Animated.View
          entering={ZoomIn.delay(reducir ? 0 : DURACION * 0.55)
            .duration(340)
            .easing(EASE_OUT_CUBIC)}
          style={styles.palomita}
        >
          <Ionicons name="checkmark" size={46} color="#FFFFFF" />
        </Animated.View>
        <Animated.View
          entering={FadeIn.delay(reducir ? 0 : DURACION * 0.7).duration(300)}
          style={styles.textos}
        >
          <Text style={[INTER.semibold, styles.titulo, { color: c.texto }]}>
            Pedido enviado
          </Text>
          <Text style={[INTER.regular, styles.nota, { color: c.suave }]}>
            Abriendo el chat con el vendedor…
          </Text>
        </Animated.View>
      </View>
    </View>
  );
}

const LADO_PALOMITA = 86;

const styles = StyleSheet.create({
  // Centrado y un poco más arriba del medio, con más aire entre la palomita y el texto
  centro: {
    alignItems: "center",
    justifyContent: "center",
    gap: 24,
    paddingHorizontal: 24,
    paddingBottom: 70,
  },
  palomita: {
    width: LADO_PALOMITA,
    height: LADO_PALOMITA,
    borderRadius: LADO_PALOMITA / 2,
    backgroundColor: AZUL_PEDIR,
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { alignItems: "center", gap: 6 },
  titulo: { fontSize: 22, textAlign: "center" },
  nota: { fontSize: 14.5, textAlign: "center" },
});
