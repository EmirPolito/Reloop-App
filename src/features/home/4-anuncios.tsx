import { memo, useCallback, useContext, useEffect, useState } from "react";
import { StyleSheet, View, useWindowDimensions } from "react-native";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  interpolate,
  useAnimatedReaction,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";

import { BloqueoScrollContext } from "@/components/bloqueoScroll";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { MAX_CONTENT_WIDTH } from "@/constants/medidas";
import {
  PROPORCION_ANUNCIO,
  TarjetaAnuncio,
} from "@/features/anuncios/components/TarjetaAnuncio";
import type { Anuncio } from "@/features/anuncios/logica/reglasAnuncio";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";

/** Margen de la lista del inicio a cada lado */
const MARGEN_LISTA = 16;
/** Cada cuánto pasa solo al siguiente anuncio */
const CADA_MS = 4500;
/** Tarjetas a la vista: la de enfrente y dos detrás */
const A_LA_VISTA = 3;
/** Lo que cada tarjeta de atrás asoma por arriba de la de enfrente */
const ASOMA = 14;
/** Lo que se encoge cada tarjeta de atrás */
const ENCOGE = 0.05;
/** Lo que hay que arrastrar (fracción del ancho) o la velocidad para que pase al siguiente */
const UMBRAL = 0.3;
const VELOCIDAD_CAMBIO = 350;
/**
 * Cambio de anuncio, de un solo trazo: sale de lado rápido y regresa por detrás frenando, sin
 * pausas
 */
const CAMBIO = { duration: 560, easing: Easing.out(Easing.cubic) };
/** En automático, más pausado: para que se vea bien la salida y el regreso por detrás */
const AUTOMATICO = { duration: 1000, easing: Easing.inOut(Easing.cubic) };
/** Al no pasar, vuelve a su lugar */
const REGRESO = { duration: 260, easing: Easing.out(Easing.cubic) };
/** Lo que gira la tarjeta en lo más lejos de su salida */
const GIRO = 7;
/** Puntos de abajo: como máximo tres */
const MAX_PUNTOS = 3;
const LADO_PUNTO = 7;
/** El punto del anuncio que se ve: un poco más ancho */
const ANCHO_ACTIVO = 16;

/** Módulo que siempre da de 0 a n (también con negativos) */
function modulo(a: number, n: number) {
  "worklet";
  return ((a % n) + n) % n;
}

/**
 * Los anuncios de quienes tienen Premium, en una pila: el de enfrente completo y, detrás, hasta
 * dos más que asoman por arriba (abajo no se ve nada). Al pasar, el de enfrente sale de lado
 * (en zigzag: uno a la izquierda, el siguiente a la derecha, o hacia donde lo arrastres) y
 * vuelve al fondo de la pila, así que siempre se ven los mismos. Pasan solos cada pocos
 * segundos y abajo van los puntos que indican en cuál vas.
 */
export const AnunciosInicio = memo(function AnunciosInicio({
  anuncios,
}: {
  anuncios: Anuncio[];
}) {
  const { width } = useWindowDimensions();
  const { openUserProfile } = useNavegacion();
  const bloqueo = useContext(BloqueoScrollContext);
  /** Cuántos han pasado (con decimales mientras uno sale); nunca vuelve atrás */
  const progreso = useSharedValue(0);
  const inicio = useSharedValue(0);
  /** Hacia dónde sale el de enfrente: -1 izquierda, 1 derecha */
  const lado = useSharedValue(-1);
  const arrastrando = useSharedValue(0);
  // Con el dedo encima (aunque no se mueva), no pasa solo: para verlo con calma
  const presionado = useSharedValue(0);
  // Al tocarlos, el siguiente paso automático se salta: no se mueven bajo el dedo
  const tocado = useSharedValue(0);
  /**
   * El de enfrente para el orden de las capas (no se anima): a medio camino, ya fuera de la pila,
   * el que sale pasa al fondo y regresa por detrás de los demás
   */
  const [frente, setFrente] = useState(0);

  const total = anuncios.length;
  const ancho = Math.min(width, MAX_CONTENT_WIDTH) - MARGEN_LISTA * 2;
  const alto = Math.round(ancho * PROPORCION_ANUNCIO);
  const arriba = total > 1 ? ASOMA * (Math.min(total, A_LA_VISTA) - 1) : 0;

  useAnimatedReaction(
    () => modulo(Math.floor(progreso.get() + 0.5), Math.max(total, 1)),
    (actual, antes) => {
      if (actual !== antes) scheduleOnRN(setFrente, actual);
    },
    [total],
  );

  /** Pasa al siguiente: el de enfrente sale hacia `lado` y regresa al fondo */
  const pasar = useCallback(
    (desde: number, automatico = false) => {
      "worklet";
      progreso.set(withTiming(desde + 1, automatico ? AUTOMATICO : CAMBIO));
    },
    [progreso],
  );

  // Movimiento automático, en zigzag
  useEffect(() => {
    if (total < 2) return;
    const reloj = setInterval(() => {
      if (arrastrando.get() === 1 || presionado.get() === 1) return;
      if (tocado.get() === 1) {
        tocado.set(0);
        return;
      }
      const actual = Math.round(progreso.get());
      lado.set(actual % 2 === 0 ? -1 : 1);
      pasar(actual, true);
    }, CADA_MS);
    return () => clearInterval(reloj);
  }, [total, progreso, arrastrando, presionado, tocado, lado, pasar]);

  // De lado se arrastra el de enfrente (hacia cualquier lado pasa al siguiente); de arriba a
  // abajo sigue moviéndose el inicio
  const arrastre = Gesture.Pan()
    .enabled(total > 1)
    .activeOffsetX([-10, 10])
    .failOffsetY([-10, 10])
    // Mientras se mantiene presionado no pasa solo; al soltar espera una vuelta completa
    .onTouchesDown(() => {
      presionado.set(1);
      tocado.set(1);
    })
    .onTouchesUp(() => {
      presionado.set(0);
    })
    .onTouchesCancelled(() => {
      presionado.set(0);
    })
    .onStart((e) => {
      inicio.set(Math.round(progreso.get()));
      lado.set(e.translationX < 0 ? -1 : 1);
      bloqueo?.set(1);
      arrastrando.set(1);
      tocado.set(1);
    })
    .onUpdate((e) => {
      // Se puede cambiar de lado a medio arrastre
      if (e.translationX !== 0) lado.set(e.translationX < 0 ? -1 : 1);
      // El dedo solo la saca (la primera mitad del trazo); al soltar regresa por detrás
      const avance = Math.min(Math.abs(e.translationX) / ancho, 0.98) / 2;
      progreso.set(inicio.get() + avance);
    })
    .onEnd((e) => {
      const avance = (progreso.get() - inicio.get()) * 2;
      const rapido = Math.abs(e.velocityX) > VELOCIDAD_CAMBIO;
      if (avance > UMBRAL || (rapido && avance > 0.05)) {
        pasar(inicio.get());
      } else {
        progreso.set(withTiming(inicio.get(), REGRESO));
      }
    })
    .onFinalize(() => {
      // También si el gesto se cancela (p. ej., al mover el inicio de arriba a abajo)
      presionado.set(0);
      bloqueo?.set(0);
      arrastrando.set(0);
    });

  // El de enfrente se dibuja al final (encima); los demás, del fondo hacia adelante
  const orden = anuncios
    .map((anuncio, i) => ({ anuncio, i, atras: modulo(i - frente, total) }))
    .sort((a, b) => b.atras - a.atras);

  return (
    <View style={styles.zona}>
      <GestureDetector gesture={arrastre}>
        <View accessibilityLabel="Anuncios" style={{ height: alto + arriba }}>
          {orden.map(({ anuncio, i }) => (
            <CapaAnuncio
              key={anuncio.id}
              indice={i}
              total={total}
              progreso={progreso}
              lado={lado}
              ancho={ancho}
              arriba={arriba}
            >
              <TarjetaAnuncio
                anuncio={anuncio}
                ancho={ancho}
                onAbrirPerfil={openUserProfile}
              />
            </CapaAnuncio>
          ))}
        </View>
      </GestureDetector>

      {total > 1 ? (
        <View
          pointerEvents="none"
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.puntos}
        >
          {Array.from({ length: Math.min(total, MAX_PUNTOS) }, (_, i) => (
            <Punto key={i} indice={i} total={total} progreso={progreso} />
          ))}
        </View>
      ) : null}
    </View>
  );
});

/**
 * Una tarjeta de la pila, según cuántos lugares está detrás del de enfrente. La que sale hace un
 * solo trazo: se va de lado girando un poco y regresa por detrás hasta el fondo; más allá de la
 * tercera no se ven.
 */
function CapaAnuncio({
  indice,
  total,
  progreso,
  lado,
  ancho,
  arriba,
  children,
}: {
  indice: number;
  total: number;
  progreso: SharedValue<number>;
  lado: SharedValue<number>;
  ancho: number;
  arriba: number;
  children: React.ReactNode;
}) {
  const estilo = useAnimatedStyle(() => {
    const atras = modulo(indice - progreso.get(), total);
    if (atras > total - 1) {
      // Sale (t de 0 a 1): a la mitad está fuera, a un lado; al final, en el fondo de la pila
      const t = total - atras;
      const fondo = Math.min(total - 1, A_LA_VISTA - 1);
      const vaiven = Math.sin(Math.PI * t);
      return {
        opacity:
          total - 1 >= A_LA_VISTA
            ? interpolate(t, [0.5, 1], [1, 0], "clamp")
            : 1,
        transform: [
          {
            translateX: lado.get() * vaiven * (ancho + MARGEN_LISTA * 2),
          },
          { translateY: interpolate(t, [0, 1], [0, -fondo * ASOMA]) },
          { scale: interpolate(t, [0, 1], [1, 1 - fondo * ENCOGE]) },
          { rotate: `${lado.get() * vaiven * GIRO}deg` },
        ],
      };
    }
    const lugar = Math.min(atras, A_LA_VISTA - 1);
    return {
      opacity: interpolate(
        atras,
        [A_LA_VISTA - 1, A_LA_VISTA],
        [1, 0],
        "clamp",
      ),
      transform: [
        { translateX: 0 },
        { translateY: -lugar * ASOMA },
        { scale: 1 - lugar * ENCOGE },
        { rotate: "0deg" },
      ],
    };
  });
  // Solo la de enfrente recibe toques (avatar y flecha)
  const toques = useAnimatedStyle(() => ({
    pointerEvents:
      modulo(Math.round(progreso.get()), total) === indice ? "auto" : "none",
  }));
  return (
    <Animated.View style={[styles.capa, { top: arriba }, estilo, toques]}>
      {children}
    </Animated.View>
  );
}

/**
 * Un punto: se estira mientras su anuncio está enfrente. Con más de tres anuncios, el primero
 * y el último tienen su punto y todos los de en medio comparten el del centro.
 */
function Punto({
  indice,
  total,
  progreso,
}: {
  indice: number;
  total: number;
  progreso: SharedValue<number>;
}) {
  const { isDark } = useAppTheme();
  const estilo = useAnimatedStyle(() => {
    const q = modulo(progreso.get(), total);
    let enPuntos = q;
    if (q > total - 1) {
      // Del último al primero
      enPuntos = Math.min(total, MAX_PUNTOS) - 1;
      enPuntos *= total - q;
    } else if (total > MAX_PUNTOS) {
      if (q <= 1) enPuntos = q;
      else if (q >= total - 2) enPuntos = q - (total - MAX_PUNTOS);
      else enPuntos = 1;
    }
    const cerca = Math.abs(enPuntos - indice);
    return {
      width: interpolate(cerca, [0, 1], [ANCHO_ACTIVO, LADO_PUNTO], "clamp"),
      opacity: interpolate(cerca, [0, 1], [1, 0.3], "clamp"),
    };
  });
  return (
    <Animated.View
      style={[
        styles.punto,
        { backgroundColor: isDark ? "#FFFFFF" : "#1C1C1E" },
        estilo,
      ]}
    />
  );
}

const styles = StyleSheet.create({
  zona: { marginTop: 10 },
  // Encoge desde arriba: así la de atrás asoma por arriba y abajo no se ve
  capa: { position: "absolute", left: 0, transformOrigin: "top center" },
  puntos: {
    flexDirection: "row",
    justifyContent: "center",
    alignItems: "center",
    gap: 6,
    marginTop: 12,
  },
  punto: { height: LADO_PUNTO, borderRadius: LADO_PUNTO / 2 },
});
