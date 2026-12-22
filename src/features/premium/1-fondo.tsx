import { StyleSheet, View, useWindowDimensions } from "react-native";
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  type SharedValue,
} from "react-native-reanimated";
import Svg, { G, Path, Polyline } from "react-native-svg";

import { FORMA } from "@/components/ui/InsigniaPremium";
import { ALTO_CABECERA } from "@/features/home/1-cabecera";
import {
  FondoInicio,
  useRelojHeader,
} from "@/features/home/components/FondoInicio";
import { ALTO_OLA, OlaHoja } from "@/features/home/components/OlaHoja";

/** Las insignias del fondo: blancas y casi transparentes; esto es lo más que brillan */
const OPACIDAD_INSIGNIAS = 0.3;
/** Como el polvo, pero de abajo hacia arriba: cada una cruza el header entero (s por vuelta) */
const VIDA_INSIGNIA = 9;
/** En qué parte de su subida ya brillan del todo y desde cuál se empiezan a apagar */
const APARECE = 0.18;
const SE_APAGA = 0.7;
/**
 * Cada una: `x` en fracción del ancho, su lado, su giro y `fase` (en qué parte de la subida va
 * al abrir). Repartidas a lo ancho y desfasadas, para que siempre haya varias en todo el header.
 */
const INSIGNIAS = [
  { x: 0.02, lado: 26, giro: -14, fase: 0.0 },
  { x: 0.1, lado: 20, giro: 10, fase: 0.55 },
  { x: 0.17, lado: 32, giro: 18, fase: 0.27 },
  { x: 0.26, lado: 22, giro: -8, fase: 0.8 },
  { x: 0.33, lado: 28, giro: 12, fase: 0.12 },
  { x: 0.41, lado: 18, giro: -18, fase: 0.66 },
  { x: 0.48, lado: 30, giro: 6, fase: 0.4 },
  { x: 0.56, lado: 22, giro: 16, fase: 0.92 },
  { x: 0.63, lado: 26, giro: -10, fase: 0.2 },
  { x: 0.7, lado: 20, giro: 8, fase: 0.6 },
  { x: 0.77, lado: 32, giro: -16, fase: 0.34 },
  { x: 0.85, lado: 22, giro: 14, fase: 0.74 },
  { x: 0.91, lado: 28, giro: -6, fase: 0.05 },
  { x: 0.96, lado: 20, giro: 12, fase: 0.47 },
] as const;

/** Arriba de la pantalla Premium: el mismo azul del inicio, con insignias opacas y sus olas */
export function CabeceraPremium({ arriba }: { arriba: number }) {
  const { width } = useWindowDimensions();
  // El polvo avanza parejo: aquí no hay lista que jalar
  const sinJalon = useSharedValue(0);
  const { reloj, rapidez } = useRelojHeader(sinJalon, sinJalon);
  // El azul llega hasta lo más alto de las olas; ellas bajan desde ahí
  const alto = arriba + ALTO_CABECERA - ALTO_OLA;
  return (
    <View pointerEvents="none" style={styles.cabecera}>
      <View style={[styles.azul, { height: alto }]}>
        <FondoInicio reloj={reloj} rapidez={rapidez} />
        {INSIGNIAS.map(({ x, lado, giro, fase }) => (
          <InsigniaFlotante
            key={x}
            reloj={reloj}
            fase={fase}
            izquierda={x * width - lado / 2}
            alto={alto}
            lado={lado}
            giro={giro}
          />
        ))}
      </View>
      <OlaHoja top={alto} />
    </View>
  );
}

/** Una insignia del fondo: sale de abajo, cruza el header subiendo y se apaga arriba */
function InsigniaFlotante({
  reloj,
  fase,
  izquierda,
  alto,
  lado,
  giro,
}: {
  /** Segundos que lleva el polvo del header */
  reloj: SharedValue<number>;
  /** De 0 a 1: en qué parte de su vuelta empieza */
  fase: number;
  izquierda: number;
  /** Alto del azul: lo que recorre */
  alto: number;
  lado: number;
  giro: number;
}) {
  const estilo = useAnimatedStyle(() => {
    const vueltas = reloj.get() / VIDA_INSIGNIA + fase;
    const avance = vueltas - Math.floor(vueltas);
    let brillo = 1;
    if (avance < APARECE) brillo = avance / APARECE;
    else if (avance > SE_APAGA) brillo = (1 - avance) / (1 - SE_APAGA);
    return {
      opacity: OPACIDAD_INSIGNIAS * brillo,
      transform: [
        // Empieza justo debajo del azul y termina arriba, fuera de él
        { translateY: -(alto + lado) * avance },
        { rotate: `${giro}deg` },
      ],
    };
  });
  return (
    <Animated.View
      style={[
        styles.insignia,
        { left: izquierda, top: alto, width: lado, height: lado },
        estilo,
      ]}
    >
      <Svg width={lado} height={lado} viewBox="0 0 22 22">
        <Path d={FORMA} fill="#FFFFFF" />
        {/* La palomita, calada: se ve el azul a través */}
        <G transform="translate(5.5 5.5) scale(0.4583)">
          <Polyline
            points="5 12.5 10 17.5 19 7.5"
            fill="none"
            stroke="#1E7BFE"
            strokeWidth={3.5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </G>
      </Svg>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  insignia: { position: "absolute" },
  cabecera: { position: "absolute", top: 0, left: 0, right: 0 },
  // Recorta el polvo y las insignias a su alto
  azul: { overflow: "hidden" },
});
