import { StyleSheet, View } from "react-native";
import Animated, {
  interpolate,
  useAnimatedStyle,
  type DerivedValue,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { AZUL_BANNER } from "@/constants/azulBanner";
import { JALON_COMPLETO } from "./FondoInicio";

const LADO = 30;
const GROSOR = 3.2;
const RADIO = (LADO - GROSOR) / 2;
const VUELTA = 2 * Math.PI * RADIO;
/** Pedazos del círculo y cuánto ocupa cada uno (sin sus puntas redondas); lo demás es espacio */
const PEDAZOS = 6;
const LLENO = (VUELTA / PEDAZOS) * 0.42;
/** Lo que gira por segundo del reloj, que al actualizar ya va más rápido */
const GRADOS = 50;

/**
 * La rueda de jalar para actualizar: un círculo de pedazos grises que se van llenando de azul
 * conforme se jala. Completa, ya se puede soltar; al soltar gira hasta que termina. Va detrás de
 * la lista, en el hueco que esta deja al bajar.
 */
export function RuedaActualizar({
  jalon,
  hueco,
  reloj,
  inicioGiro,
  margen,
}: {
  /** Cuánto se ha jalado la lista hacia abajo */
  jalon: SharedValue<number>;
  /** Lo que la lista se queda abajo mientras se actualiza (0 si no) */
  hueco: DerivedValue<number>;
  /** El del polvo del header: giran a la par */
  reloj: SharedValue<number>;
  /** Lo que marcaba el reloj al soltar: la rueda empieza a girar desde arriba */
  inicioGiro: SharedValue<number>;
  /** Aire que la lista ya tiene arriba: cuenta para centrarla en el hueco */
  margen: number;
}) {
  const { isDark } = useAppTheme();
  const estilo = useAnimatedStyle(() => {
    const abierto = jalon.get() + hueco.get();
    const giro =
      hueco.get() > 0 ? (reloj.get() - inicioGiro.get()) * GRADOS : 0;
    return {
      opacity: interpolate(abierto, [6, 26], [0, 1], "clamp"),
      transform: [
        { translateY: (abierto + margen - LADO) / 2 },
        { rotate: `${giro % 360}deg` },
      ],
    };
  });
  return (
    <Animated.View pointerEvents="none" style={[styles.rueda, estilo]}>
      {Array.from({ length: PEDAZOS }, (_, i) => (
        <View
          key={i}
          style={[
            StyleSheet.absoluteFill,
            // El primero, arriba; los demás, en el sentido del reloj
            { transform: [{ rotate: `${(i * 360) / PEDAZOS - 90}deg` }] },
          ]}
        >
          <Pedazo color={isDark ? "#3F3F46" : "#DADDE3"} />
          <PedazoLleno indice={i} jalon={jalon} hueco={hueco} />
        </View>
      ))}
    </Animated.View>
  );
}

/** El azul de un pedazo: aparece cuando el jalón llega a su parte */
function PedazoLleno({
  indice,
  jalon,
  hueco,
}: {
  indice: number;
  jalon: SharedValue<number>;
  hueco: DerivedValue<number>;
}) {
  const estilo = useAnimatedStyle(() => {
    const llenos =
      hueco.get() > 0 ? PEDAZOS : (jalon.get() / JALON_COMPLETO) * PEDAZOS;
    return { opacity: Math.max(0, Math.min(llenos - indice, 1)) };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, estilo]}>
      <Pedazo color={AZUL_BANNER} />
    </Animated.View>
  );
}

function Pedazo({ color }: { color: string }) {
  return (
    <Svg width={LADO} height={LADO} style={StyleSheet.absoluteFill}>
      <Circle
        cx={LADO / 2}
        cy={LADO / 2}
        r={RADIO}
        fill="none"
        stroke={color}
        strokeWidth={GROSOR}
        strokeLinecap="round"
        strokeDasharray={[LLENO, VUELTA]}
      />
    </Svg>
  );
}

const styles = StyleSheet.create({
  rueda: {
    position: "absolute",
    top: 0,
    alignSelf: "center",
    width: LADO,
    height: LADO,
  },
});
