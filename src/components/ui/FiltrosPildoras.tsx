import { useEffect, useRef, useState } from "react";
import {
  Pressable,
  StyleSheet,
  View,
  type LayoutChangeEvent,
} from "react-native";
import Animated, {
  Easing,
  interpolateColor,
  useAnimatedStyle,
  useDerivedValue,
  useSharedValue,
  withSpring,
  withTiming,
} from "react-native-reanimated";

import { useBloquearListaAlArrastrar } from "@/components/bloqueoScroll";
import { AZUL_BANNER } from "@/constants/azulBanner";
import { useAppTheme } from "@/components/tema/ProveedorTema";

export interface OpcionFiltro<T extends string> {
  id: T;
  texto: string;
}

interface Posicion {
  x: number;
  ancho: number;
}

/** Alto de cada píldora: más bajita que el buscador (50) */
const ALTO = 36;
/** La orilla de la marca que va adelante, y el color del texto: rápido y frena suave */
const ADELANTE = { duration: 240, easing: Easing.bezier(0.25, 1, 0.5, 1) };
/** La orilla de atrás la alcanza después: la marca se estira y al llegar se asienta con un rebote */
const ATRAS = { duration: 420, dampingRatio: 0.72 };

/** Grises, y la elegida en el azul del nav con texto blanco */
function coloresPildora(isDark: boolean) {
  return {
    fondo: isDark ? "#2C2C2E" : "#F0F0F2",
    texto: isDark ? "#C4C7CC" : "#6B6B72",
    textoActiva: "#FFFFFF",
  };
}

/**
 * Píldoras de filtro sueltas, cada una con su fondo gris (favoritos, notificaciones y chats).
 * Si caben, llenan el ancho; si no, se deslizan a los lados y al elegir una la fila la deja al
 * centro. Una sola marca azul se desliza hasta la elegida, estirándose, en el hilo de UI: va
 * encima de los fondos grises y debajo de los textos.
 */
export function FiltrosPildoras<T extends string>({
  opciones,
  activo,
  onCambiar,
  iguales = false,
}: {
  opciones: OpcionFiltro<T>[];
  activo: T;
  onCambiar: (id: T) => void;
  /** Todas del mismo ancho, de orilla a orilla de la tarjeta de chats */
  iguales?: boolean;
}) {
  const { isDark } = useAppTheme();
  const scroll = useRef<Animated.ScrollView>(null);
  // Dentro de una lista (el inicio), esta no se mueve mientras se arrastran las píldoras
  const alArrastrar = useBloquearListaAlArrastrar();
  // Solo se usa al tocar (para centrar la elegida): una ref, no estado que redibuje
  const anchoVista = useRef(0);
  const [posiciones, setPosiciones] = useState<Record<string, Posicion>>({});
  // Las dos orillas de la marca (sin ancho hasta medir la elegida)
  const izquierda = useSharedValue(0);
  const derecha = useSharedValue(0);
  const marcada = useRef<string | null>(null);

  const elegida = posiciones[activo];
  useEffect(() => {
    if (!elegida) return;
    const x = elegida.x;
    const fin = elegida.x + elegida.ancho;
    // De golpe la primera vez o si solo cambió de tamaño; al elegir otra, deslizándose
    if (marcada.current === null || marcada.current === activo) {
      izquierda.set(x);
      derecha.set(fin);
    } else if (x > izquierda.get()) {
      derecha.set(withTiming(fin, ADELANTE));
      izquierda.set(withSpring(x, ATRAS));
    } else {
      izquierda.set(withTiming(x, ADELANTE));
      derecha.set(withSpring(fin, ATRAS));
    }
    marcada.current = activo;
  }, [activo, elegida, izquierda, derecha]);

  const estiloMarca = useAnimatedStyle(() => ({
    width: Math.max(0, derecha.get() - izquierda.get()),
    transform: [{ translateX: izquierda.get() }],
  }));

  const elegir = (id: T) => {
    onCambiar(id);
    const pos = posiciones[id];
    if (pos && anchoVista.current > 0) {
      scroll.current?.scrollTo({
        x: Math.max(0, pos.x + pos.ancho / 2 - anchoVista.current / 2),
        animated: true,
      });
    }
  };

  return (
    <Animated.ScrollView
      ref={scroll}
      horizontal
      onScroll={alArrastrar}
      accessibilityRole="tablist"
      showsHorizontalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      onLayout={(e: LayoutChangeEvent) => {
        anchoVista.current = e.nativeEvent.layout.width;
      }}
      style={styles.fila}
      contentContainerStyle={[
        styles.contenido,
        iguales && styles.contenidoIguales,
      ]}
    >
      {opciones.map(({ id }) => {
        const pos = posiciones[id];
        return pos ? (
          <View
            key={`fondo-${id}`}
            pointerEvents="none"
            style={[
              styles.fondo,
              {
                left: pos.x,
                width: pos.ancho,
                backgroundColor: coloresPildora(isDark).fondo,
              },
            ]}
          />
        ) : null;
      })}
      <Animated.View
        pointerEvents="none"
        style={[styles.fondo, styles.marca, estiloMarca]}
      />
      {opciones.map((opcion) => (
        <Opcion
          key={opcion.id}
          texto={opcion.texto}
          activa={activo === opcion.id}
          isDark={isDark}
          igual={iguales}
          onLayout={(e) => {
            const { x, width } = e.nativeEvent.layout;
            setPosiciones((previas) => ({
              ...previas,
              [opcion.id]: { x, ancho: width },
            }));
          }}
          onPress={() => elegir(opcion.id)}
        />
      ))}
    </Animated.ScrollView>
  );
}

/** El texto de una píldora, que pasa de gris a blanco al elegirla; los fondos van detrás */
function Opcion({
  texto,
  activa,
  isDark,
  igual,
  onPress,
  onLayout,
}: {
  texto: string;
  activa: boolean;
  isDark: boolean;
  igual: boolean;
  onPress: () => void;
  onLayout: (e: LayoutChangeEvent) => void;
}) {
  const colores = coloresPildora(isDark);

  const progreso = useDerivedValue(() =>
    withTiming(activa ? 1 : 0, ADELANTE),
  );
  const estiloTexto = useAnimatedStyle(() => ({
    color: interpolateColor(
      progreso.get(),
      [0, 1],
      [colores.texto, colores.textoActiva],
    ),
  }));

  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: activa }}
      onPress={onPress}
      onLayout={onLayout}
      style={[styles.opcion, igual && styles.opcionIgual]}
    >
      <Animated.Text
        numberOfLines={1}
        // En pantallas angostas la letra se achica un poco en vez de cortarse
        adjustsFontSizeToFit={igual}
        style={[styles.texto, estiloTexto]}
      >
        {texto}
      </Animated.Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // Mismo espacio arriba y abajo que antes (la neblina de la cabecera cuenta con él)
  fila: { marginTop: 20, marginBottom: 16, flexGrow: 0 },
  contenido: { flexGrow: 1, paddingHorizontal: 15, gap: 8 },
  // 12: el margen de la tarjeta de chats
  contenidoIguales: { paddingHorizontal: 12, gap: 10 },
  fondo: { position: "absolute", top: 0, height: ALTO, borderRadius: 999 },
  marca: { left: 0, backgroundColor: AZUL_BANNER },
  opcion: {
    flexGrow: 1,
    height: ALTO,
    paddingHorizontal: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  // El ancho ya lo da el reparto: con menos relleno el texto cabe en pantallas angostas
  opcionIgual: { flexBasis: 0, paddingHorizontal: 6 },
  texto: { fontFamily: "Inter_500Medium", fontSize: 14 },
});
