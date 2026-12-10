import { useEffect } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import { bottomInsetBarra, ALTO_CAPSULA } from "@/features/navigation/barra/estilos";
import { IconoMapa } from "../IconoMapa";

/** Aire entre el botón de crear y este */
const SEPARACION = 12;
const NARANJA = "#FF8A1F";
const GRIS = "#9CA3AF";
const PARPADEO = { duration: 750, easing: Easing.inOut(Easing.quad) };

/**
 * El botón del mapa del campus: un círculo igual al de crear, justo encima, en el inicio. El
 * icono parpadea en naranja mientras apareces en el mapa y es gris si no.
 * `avisar` pone un punto cuando hay una solicitud de encuentro esperando respuesta.
 */
export function BotonMapa({
  onPress,
  isDark,
  activo,
  avisar,
}: {
  onPress: () => void;
  isDark: boolean;
  /** La ubicación está encendida: apareces en el mapa */
  activo: boolean;
  avisar: boolean;
}) {
  const insets = useSafeAreaInsets();
  const quieto = useReducedMotion();
  const opacidad = useSharedValue(1);

  useEffect(() => {
    if (!activo || quieto) return;
    opacidad.set(withRepeat(withTiming(0.25, PARPADEO), -1, true));
    return () => {
      cancelAnimation(opacidad);
      opacidad.set(1);
    };
  }, [activo, quieto, opacidad]);
  const estiloIcono = useAnimatedStyle(() => ({ opacity: opacidad.get() }));

  return (
    <Animated.View
      entering={FadeIn.duration(180)}
      exiting={FadeOut.duration(120)}
      pointerEvents="box-none"
      style={[
        estilos.contenedor,
        { bottom: bottomInsetBarra(insets.bottom) + ALTO_CAPSULA + SEPARACION },
      ]}
    >
      <PressableScale
        accessibilityRole="button"
        accessibilityLabel={`Mapa del campus, ubicación ${activo ? "encendida" : "apagada"}${avisar ? ", tienes una solicitud de encuentro" : ""}`}
        onPress={onPress}
        scaleTo={0.93}
        style={[estilos.boton, { backgroundColor: isDark ? "#FFFFFF" : "#101010" }]}
      >
        <Animated.View style={estiloIcono}>
          <IconoMapa size={27} color={activo ? NARANJA : GRIS} />
        </Animated.View>
        {avisar ? <View style={estilos.aviso} /> : null}
      </PressableScale>
    </Animated.View>
  );
}

const estilos = StyleSheet.create({
  // Alineado a la derecha, con el mismo margen que el botón de crear
  contenedor: { position: "absolute", right: 18 },
  boton: {
    width: ALTO_CAPSULA,
    height: ALTO_CAPSULA,
    borderRadius: ALTO_CAPSULA / 2,
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 4px 14px rgba(0,0,0,0.08)",
  },
  aviso: {
    position: "absolute",
    top: 2,
    right: 2,
    width: 13,
    height: 13,
    borderRadius: 7,
    backgroundColor: "#FF3366",
    borderWidth: 2,
    borderColor: "#FFFFFF",
  },
});
