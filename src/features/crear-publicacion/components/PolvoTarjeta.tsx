import { memo } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  type SharedValue,
} from "react-native-reanimated";

/** Lo que dura una partícula y en qué parte de su vida brilla más (como en el banner) */
const VIDA = 2.8;
const PICO = 0.7;
/** Lo que sube por segundo */
const SUBE = 7;
/**
 * Los puntos se reparten en capas que aparecen desfasadas: se ven decenas de partículas, pero
 * solo se anima una vista por capa
 */
const CAPAS = 6;
const PUNTOS_POR_CAPA = 14;

/** Número de 0 a 1, siempre el mismo para la misma entrada */
function azar(n: number) {
  "worklet";
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
}

/** El polvo brillante del banner de Premium, para el fondo de una tarjeta de crear */
export const PolvoTarjeta = memo(function PolvoTarjeta({
  semilla,
  reloj,
}: {
  /** Distinta en cada tarjeta, para que no brillen igual */
  semilla: number;
  /** Segundos que lleva la animación, compartidos por todas las tarjetas */
  reloj: SharedValue<number>;
}) {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill}>
      {Array.from({ length: CAPAS }, (_, i) => (
        <Capa key={i} semilla={semilla * CAPAS + i} indice={i} reloj={reloj} />
      ))}
    </View>
  );
});

function Capa({
  semilla,
  indice,
  reloj,
}: {
  semilla: number;
  indice: number;
  reloj: SharedValue<number>;
}) {
  const estilo = useAnimatedStyle(() => {
    const vueltas = reloj.get() / VIDA + indice / CAPAS + azar(semilla) / CAPAS;
    const ciclo = Math.floor(vueltas);
    const avance = vueltas - ciclo;
    return {
      opacity: avance < PICO ? avance / PICO : (1 - avance) / (1 - PICO),
      transform: [
        // En cada vuelta sale un poco corrida: no se repite en el mismo lugar
        { translateX: (azar(semilla + ciclo * 31) - 0.5) * 24 },
        { translateY: -SUBE * VIDA * avance },
      ],
    };
  });
  return (
    <Animated.View style={[StyleSheet.absoluteFill, estilo]}>
      {Array.from({ length: PUNTOS_POR_CAPA }, (_, i) => {
        const n = semilla * 97 + i * 13;
        const lado = 0.9 + azar(n + 3) * 1.4;
        return (
          <View
            key={i}
            style={{
              position: "absolute",
              left: `${6 + azar(n + 1) * 88}%`,
              top: `${16 + azar(n + 2) * 78}%`,
              width: lado,
              height: lado,
              borderRadius: lado / 2,
              backgroundColor: "#FFFFFF",
            }}
          />
        );
      })}
    </Animated.View>
  );
}
