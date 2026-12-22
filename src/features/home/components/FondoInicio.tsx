import { LinearGradient } from "expo-linear-gradient";
import { useFocusEffect } from "expo-router";
import { useCallback } from "react";
import { StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
  type FrameInfo,
  type SharedValue,
} from "react-native-reanimated";

import { AZULES_BANNER } from "@/constants/azulBanner";
import { PolvoTarjeta } from "@/features/crear-publicacion/components/PolvoTarjeta";

/** Blanco encima de los azules: los suaviza un poco, sin que se vean claros */
export const VELO = "rgba(255,255,255,0.12)";
/** Partículas de polvo por capa: es una franja baja, pero de todo el ancho */
const PUNTOS_POLVO = 8;
/** Las que se suman, por capa, al jalar para actualizar */
const PUNTOS_EXTRA = 16;

/** Cuántas veces más rápido va el polvo al jalar del todo y mientras se actualiza */
const RAPIDEZ_MAXIMA = 9;
/** Lo que hay que jalar para que se actualice al soltar (y para llegar a esa rapidez) */
export const JALON_COMPLETO = 58;
/** Lo que tarda en tomar la rapidez nueva (ms): acelera y frena suave */
const INERCIA = 180;

/**
 * El reloj del polvo del header: avanza parejo y se acelera (`rapidez`) al jalar la lista para
 * actualizar. Se detiene al salir de la pantalla.
 */
export function useRelojHeader(
  /** Cuánto se ha jalado la lista hacia abajo */
  jalon: SharedValue<number>,
  /** 1 mientras se actualiza */
  actualizando: SharedValue<number>,
) {
  const reloj = useSharedValue(0);
  const rapidez = useSharedValue(1);
  const reducido = useReducedMotion();
  const avanzar = useCallback(
    ({ timeSincePreviousFrame }: FrameInfo) => {
      "worklet";
      // Tras una pausa larga no brinca
      const ms = Math.min(timeSincePreviousFrame ?? 0, 64);
      const parte = Math.max(
        Math.min(jalon.get() / JALON_COMPLETO, 1),
        actualizando.get(),
      );
      const meta = 1 + (RAPIDEZ_MAXIMA - 1) * parte;
      rapidez.set(
        rapidez.get() + (meta - rapidez.get()) * Math.min(ms / INERCIA, 1),
      );
      reloj.set(reloj.get() + (ms / 1000) * rapidez.get());
    },
    [reloj, rapidez, jalon, actualizando],
  );
  const cuadros = useFrameCallback(avanzar, false);
  useFocusEffect(
    useCallback(() => {
      if (reducido) return;
      cuadros.setActive(true);
      return () => cuadros.setActive(false);
    }, [cuadros, reducido]),
  );
  return { reloj, rapidez };
}

/**
 * El azul detrás del header del inicio: los dos tonos del banner de Premium, de izquierda a
 * derecha y un poco más suaves, con su polvo brillante. Llena a su contenedor y es igual en claro y en oscuro.
 */
export function FondoInicio({
  reloj,
  rapidez,
}: {
  reloj: SharedValue<number>;
  /** Mientras más rápido va el polvo, más partículas se ven */
  rapidez: SharedValue<number>;
}) {
  const extra = useAnimatedStyle(() => ({
    opacity: (rapidez.get() - 1) / (RAPIDEZ_MAXIMA - 1),
  }));
  return (
    <LinearGradient
      pointerEvents="none"
      colors={AZULES_BANNER}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 0 }}
      style={StyleSheet.absoluteFill}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: VELO }]} />
      <PolvoTarjeta semilla={7} reloj={reloj} puntos={PUNTOS_POLVO} />
      <Animated.View style={[StyleSheet.absoluteFill, extra]}>
        <PolvoTarjeta semilla={19} reloj={reloj} puntos={PUNTOS_EXTRA} />
      </Animated.View>
    </LinearGradient>
  );
}
