/**
 * Fondo de Iniciar sesión y Registrarse: columnas de publicaciones inclinadas en
 * diagonal ( / ) que se desplazan sin fin, alternando hacia arriba y hacia abajo.
 */
import { Image } from "expo-image";
import { useEffect } from "react";
import { StyleSheet, useWindowDimensions, View } from "react-native";
import Animated, {
  cancelAnimation,
  Easing,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withRepeat,
  withTiming,
} from "react-native-reanimated";

/** Publicaciones de ejemplo (comida, mascotas y servicios, intercaladas) que pasan de fondo. */
export const PUBLICACIONES = [
  require("@/assets/images/auth-carrusel/comida-1.jpeg"),
  require("@/assets/images/auth-carrusel/mascota-1.jpeg"),
  require("@/assets/images/auth-carrusel/servicio-1.jpeg"),
  require("@/assets/images/auth-carrusel/comida-2.jpeg"),
  require("@/assets/images/auth-carrusel/mascota-2.jpeg"),
  require("@/assets/images/auth-carrusel/servicio-2.jpeg"),
  require("@/assets/images/auth-carrusel/comida-3.jpeg"),
  require("@/assets/images/auth-carrusel/mascota-3.jpeg"),
  require("@/assets/images/auth-carrusel/servicio-3.jpeg"),
  require("@/assets/images/auth-carrusel/comida-4.jpeg"),
  require("@/assets/images/auth-carrusel/mascota-4.jpeg"),
  require("@/assets/images/auth-carrusel/servicio-4.jpeg"),
  require("@/assets/images/auth-carrusel/comida-5.jpeg"),
  require("@/assets/images/auth-carrusel/mascota-5.jpeg"),
  require("@/assets/images/auth-carrusel/servicio-5.jpeg"),
  require("@/assets/images/auth-carrusel/comida-6.jpeg"),
  require("@/assets/images/auth-carrusel/mascota-6.jpeg"),
  require("@/assets/images/auth-carrusel/servicio-6.jpeg"),
  require("@/assets/images/auth-carrusel/mascota-7.jpeg"),
];

/** Inclinación de las columnas: positiva = la parte de arriba se va a la derecha ( / ). */
const INCLINACION = "12deg";
/** Espacio entre publicaciones. */
const ESPACIO = 10;
/** Cuántas columnas caben a lo ancho de la pantalla. */
const COLUMNAS_VISIBLES = 3.3;
/** Alto / ancho de cada publicación. */
const PROPORCION = 1.45;
/** Velocidad del desplazamiento en px por segundo. */
const VELOCIDAD = 18;

export function CarruselFondo() {
  const { width, height } = useWindowDimensions();
  const sinMovimiento = Boolean(useReducedMotion());

  const ancho = width / COLUMNAS_VISIBLES;
  const alto = ancho * PROPORCION;
  // Cuadrado que, aun girado, cubre toda la pantalla
  const lado = Math.hypot(width, height);
  const columnas = Math.ceil(lado / (ancho + ESPACIO)) + 1;
  const porColumna = Math.ceil(lado / (alto + ESPACIO)) + 1;
  const anchoFila = columnas * (ancho + ESPACIO) - ESPACIO;

  return (
    <View pointerEvents="none" style={[StyleSheet.absoluteFill, styles.marco]}>
      <View
        style={[
          styles.lienzo,
          {
            width: lado,
            height: lado,
            left: (width - lado) / 2,
            top: (height - lado) / 2,
          },
        ]}
      >
        <View
          style={[
            styles.fila,
            { width: anchoFila, left: (lado - anchoFila) / 2 },
          ]}
        >
          {Array.from({ length: columnas }, (_, i) => (
            <Columna
              key={i}
              // Cada columna empieza en otra imagen para que no se repitan en fila
              fuentes={Array.from(
                { length: porColumna },
                (_, j) => PUBLICACIONES[(i * 5 + j) % PUBLICACIONES.length],
              )}
              ancho={ancho}
              alto={alto}
              haciaArriba={i % 2 === 0}
              sinMovimiento={sinMovimiento}
            />
          ))}
        </View>
      </View>
    </View>
  );
}

function Columna({
  fuentes,
  ancho,
  alto,
  haciaArriba,
  sinMovimiento,
}: {
  fuentes: number[];
  ancho: number;
  alto: number;
  haciaArriba: boolean;
  sinMovimiento: boolean;
}) {
  // Alto de una vuelta: al terminarla, la copia queda justo donde empezó la original
  const altoVuelta = fuentes.length * (alto + ESPACIO);
  const progreso = useSharedValue(0);

  useEffect(() => {
    if (sinMovimiento) return;
    progreso.set(
      withRepeat(
        withTiming(1, {
          duration: (altoVuelta / VELOCIDAD) * 1000,
          easing: Easing.linear,
        }),
        -1,
        false,
      ),
    );
    return () => cancelAnimation(progreso);
  }, [sinMovimiento, altoVuelta, progreso]);

  const estilo = useAnimatedStyle(() => {
    const p = progreso.get();
    return {
      transform: [
        { translateY: haciaArriba ? -p * altoVuelta : (p - 1) * altoVuelta },
      ],
    };
  });

  return (
    <Animated.View style={[{ width: ancho, gap: ESPACIO }, estilo]}>
      {[...fuentes, ...fuentes].map((fuente, i) => (
        <Image
          key={i}
          source={fuente}
          contentFit="cover"
          transition={0}
          style={[styles.publicacion, { width: ancho, height: alto }]}
        />
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  marco: { overflow: "hidden" },
  lienzo: {
    position: "absolute",
    overflow: "hidden",
    transform: [{ rotate: INCLINACION }],
  },
  fila: {
    position: "absolute",
    top: 0,
    flexDirection: "row",
    gap: ESPACIO,
  },
  publicacion: {
    borderRadius: 14,
    backgroundColor: "rgba(127, 127, 127, 0.18)",
  },
});
