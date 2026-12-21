import { useEffect } from "react";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

import { IconoMapaPlegadoLinea } from "./IconoMapa";

const NARANJA = "#FF8A1F";
/** Más claro que los demás iconos del nav */
const GRIS = "#A8A8B0";
/** Lo que tarda en apagarse (y otro tanto en encenderse) */
const PARPADEO = { duration: 550, easing: Easing.inOut(Easing.quad) };

/** El mapa del campus en el nav: parpadea en naranja mientras apareces en el mapa */
export function IconoMapaNav({
  size,
  activo,
}: {
  size: number;
  /** La ubicación está encendida: apareces en el mapa */
  activo: boolean;
}) {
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
  const estilo = useAnimatedStyle(() => ({ opacity: opacidad.get() }));

  return (
    <Animated.View style={estilo}>
      <IconoMapaPlegadoLinea size={size} color={activo ? NARANJA : GRIS} />
    </Animated.View>
  );
}
