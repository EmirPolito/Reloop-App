import { Image } from "expo-image";
import * as Linking from "expo-linking";
import { useFocusEffect } from "expo-router";
import { memo, useCallback } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import Animated, {
  useAnimatedStyle,
  useFrameCallback,
  useReducedMotion,
  useSharedValue,
} from "react-native-reanimated";

import { PressableScale } from "@/components/PresionableEscala";

/** Margen de la lista del inicio a cada lado */
const MARGEN_LISTA = 16;
/** Velocidad del carrusel: avanza parejo, sin pausas (px por segundo) */
const VELOCIDAD = 48;
/** Separación entre anuncios */
const GAP = 12;
const RADIO = 24;

/**
 * Los anuncios. `url`: a dónde lleva tocarlo (el link que puso quien anuncia). Para cambiar
 * uno, reemplaza su imagen y su link.
 */
const ANUNCIOS: { id: string; source: number; url?: string }[] = [
  {
    id: "anuncio-1",
    source: require("@/assets/images/home-banners/anuncio2.png"),
    url: "https://example.com", // TODO: link del anunciante
  },
  {
    id: "anuncio-2",
    source: require("@/assets/images/home-banners/1er-banner.png"),
    url: "https://example.com", // TODO: link del anunciante
  },
  {
    id: "anuncio-3",
    source: require("@/assets/images/home-banners/anuncio2.png"),
    url: "https://example.com", // TODO: link del anunciante
  },
];

function abrirLink(url: string) {
  Linking.openURL(url).catch(() => {});
}

/** Medidas del anuncio: rectangular (más ancho que alto) y se asoma el siguiente */
function medidas(anchoPantalla: number) {
  const ancho = Math.round(Math.min(anchoPantalla * 0.78, 420));
  return { ancho, alto: Math.round(ancho * 0.44) };
}

function Anuncio({
  anuncio,
  ancho,
  alto,
}: {
  anuncio: (typeof ANUNCIOS)[number];
  ancho: number;
  alto: number;
}) {
  return (
    <PressableScale
      accessibilityRole={anuncio.url ? "link" : "image"}
      accessibilityLabel="Anuncio"
      disabled={!anuncio.url}
      onPress={() => anuncio.url && abrirLink(anuncio.url)}
      scaleTo={0.97}
      style={[styles.anuncio, { width: ancho, height: alto }]}
    >
      <Image
        source={anuncio.source}
        contentFit="cover"
        transition={0}
        style={StyleSheet.absoluteFill}
      />
    </PressableScale>
  );
}

/**
 * Los anuncios en una fila que avanza sola, pareja y sin pausas, como si fuera pasando (no
 * de uno en uno). Al terminar la fila vuelve a empezar sin que se note: va dos veces seguidas.
 * Con "reducir movimiento" se queda quieta y se desliza con el dedo.
 */
export const AnunciosInicio = memo(function AnunciosInicio() {
  const { width } = useWindowDimensions();
  const { ancho, alto } = medidas(Math.min(width, 760));
  const reducido = useReducedMotion();
  // Lo que mide una vuelta: todos los anuncios con su separación
  const vuelta = ANUNCIOS.length * (ancho + GAP);

  const avance = useSharedValue(0);
  const marcha = useFrameCallback((cuadro) => {
    const dt = cuadro.timeSincePreviousFrame ?? 0;
    avance.set((avance.get() + (dt * VELOCIDAD) / 1000) % vuelta);
  }, false);
  // Solo avanza con el inicio a la vista (en otra pestaña no gasta)
  useFocusEffect(
    useCallback(() => {
      if (reducido) return;
      marcha.setActive(true);
      return () => marcha.setActive(false);
    }, [marcha, reducido]),
  );
  const estiloFila = useAnimatedStyle(() => ({
    transform: [{ translateX: -avance.get() }],
  }));

  if (reducido) {
    return (
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        style={styles.contenedor}
        contentContainerStyle={styles.filaQuieta}
      >
        {ANUNCIOS.map((anuncio) => (
          <Anuncio
            key={anuncio.id}
            anuncio={anuncio}
            ancho={ancho}
            alto={alto}
          />
        ))}
      </ScrollView>
    );
  }

  return (
    <View
      accessibilityLabel="Anuncios de ReLoop"
      style={[styles.contenedor, { height: alto }]}
    >
      <Animated.View style={[styles.fila, estiloFila]}>
        {[0, 1].map((copia) =>
          ANUNCIOS.map((anuncio) => (
            <Anuncio
              key={`${copia}-${anuncio.id}`}
              anuncio={anuncio}
              ancho={ancho}
              alto={alto}
            />
          )),
        )}
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  // Hasta las orillas de la pantalla, debajo de las categorías
  contenedor: {
    marginHorizontal: -MARGEN_LISTA,
    marginTop: 18,
    overflow: "hidden",
  },
  fila: {
    flexDirection: "row",
    gap: GAP,
    paddingLeft: MARGEN_LISTA,
  },
  filaQuieta: { paddingHorizontal: MARGEN_LISTA, gap: GAP },
  anuncio: { borderRadius: RADIO, overflow: "hidden" },
});
