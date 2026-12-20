import { useEnPausa } from "@/components/bloqueoScroll";
import { PressableScale } from "@/components/PresionableEscala";
import { Text } from "@/components/ui/Texto";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import * as Linking from "expo-linking";
import {
  memo,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentRef,
} from "react";
import {
  Platform,
  ScrollView,
  StyleSheet,
  View,
  useWindowDimensions,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
} from "react-native";

const AUTOPLAY_MS = 4000;
/** El anuncio no llega a las orillas de la pantalla: deja este aire a cada lado */
export const MARGEN_BANNER = 5;
/**
 * Lo que el anuncio sube por detrás de la hora (el resto de la lista no se mueve). La lista
 * empieza debajo de la barra de estado y deja ver lo que sale de ella (`overflow: visible`):
 * desde iOS 26 cada pestaña (una pantalla nativa de react-native-screens que no recibe
 * `scrollEdgeEffects`) pone una neblina blanca sobre lo que queda bajo la hora dentro del
 * scroll, y sobre la foto se veía aunque no se hubiera hecho scroll. En web no hay hora: no sube
 */
const SUBIDA_BANNER = Platform.OS === "web" ? 0 : 40;
/** Lo que el anuncio crece hacia arriba (por detrás de la hora); su orilla de abajo no se mueve */
const ALARGUE_BANNER = Platform.OS === "web" ? 0 : 8;
/** Lo que sube lo que va después del anuncio (las pastillas y lo demás) */
const SUBIR_CONTENIDO = 18;
/** Lo que el anuncio sale del margen de la lista (16) para quedar a `MARGEN_BANNER` de la orilla */
const SALIDA_LATERAL = 16 - MARGEN_BANNER;
const RADIO = 34;
const GAP = 12; // separación entre anuncios

const IMAGE_STYLE = { width: "100%", height: "100%" } as const;

/**
 * Velos del anuncio: oscuros pero suaves, con muchas paradas para que se difuminen sin
 * cortes. Arriba, para que se lean el buscador, el logo y la campana; abajo, para el botón.
 */
const VELO_ARRIBA = {
  colores: [
    "rgba(0,0,0,0.72)",
    "rgba(0,0,0,0.56)",
    "rgba(0,0,0,0.34)",
    "rgba(0,0,0,0.14)",
    "rgba(0,0,0,0)",
  ],
  posiciones: [0, 0.22, 0.5, 0.78, 1],
} as const;
const VELO_ABAJO = {
  colores: [
    "rgba(0,0,0,0)",
    "rgba(0,0,0,0.03)",
    "rgba(0,0,0,0.11)",
    "rgba(0,0,0,0.22)",
    "rgba(0,0,0,0.3)",
  ],
  posiciones: [0, 0.3, 0.6, 0.85, 1],
} as const;

/**
 * Los anuncios. `url`: a dónde lleva "Saber más" (el link que puso quien anuncia); sin ella
 * no sale el botón. Para cambiar uno, reemplaza su imagen y su link.
 */
const BANNERS: { id: string; source: number; url?: string }[] = [
  {
    id: "banner-1",
    source: require("@/assets/images/home-banners/anuncio2.png"),
    url: "https://example.com", // TODO: link del anunciante
  },
  {
    id: "banner-2",
    source: require("@/assets/images/home-banners/1er-banner.png"),
    url: "https://example.com", // TODO: link del anunciante
  },
  {
    id: "banner-3",
    source: require("@/assets/images/home-banners/anuncio2.png"),
    url: "https://example.com", // TODO: link del anunciante
  },
];

/** Alto del anuncio según la pantalla (incluye la zona de la barra de estado) */
function altoBanner(anchoPantalla: number) {
  return Math.round(Math.min(Math.max(anchoPantalla * 0.92, 320), 440));
}

function abrirLink(url: string) {
  Linking.openURL(url).catch(() => {});
}

const COUNT = BANNERS.length;

/**
 * Carrusel de anuncios hasta arriba del inicio: con las esquinas redondeadas y sin llegar a
 * las orillas. La cabecera (buscador, logo y campana) va encima; abajo, "Saber más" y los
 * puntos que dicen en qué anuncio va.
 */
export const BannerInicio = memo(function BannerInicio() {
  const { width: anchoPantalla } = useWindowDimensions();
  const alto = altoBanner(anchoPantalla);
  const [width, setWidth] = useState(0);
  const [index, setIndex] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const rawRef = useRef(1);

  // Distancia entre el inicio de un slide y el siguiente
  const step = width + GAP;

  const slides = useMemo(
    () => [
      { ...BANNERS[COUNT - 1], key: "clone-start" },
      ...BANNERS.map((banner) => ({ ...banner, key: banner.id })),
      { ...BANNERS[0], key: "clone-end" },
    ],
    [],
  );

  const onLayout = useCallback((event: LayoutChangeEvent) => {
    setWidth(event.nativeEvent.layout.width);
  }, []);

  const settle = useCallback(
    (raw: number) => {
      let next = raw;
      if (raw === 0) {
        next = COUNT;
        scrollRef.current?.scrollTo({ x: next * step, animated: false });
      } else if (raw === COUNT + 1) {
        next = 1;
        scrollRef.current?.scrollTo({ x: next * step, animated: false });
      }
      rawRef.current = next;
      setIndex(next - 1);
    },
    [step],
  );

  // El punto sigue al dedo: cambia en cuanto el anuncio pasa de la mitad, sin esperar a que
  // el carrusel se detenga (solo re-dibuja cuando cambia de anuncio, no en cada cuadro)
  const alDeslizar = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width === 0) return;
      const crudo = Math.round(event.nativeEvent.contentOffset.x / step);
      // Los clones de las orillas cuentan como el último y el primero
      setIndex((((crudo - 1) % COUNT) + COUNT) % COUNT);
    },
    [width, step],
  );

  const onScrollEnd = useCallback(
    (event: NativeSyntheticEvent<NativeScrollEvent>) => {
      if (width === 0) return;
      settle(Math.round(event.nativeEvent.contentOffset.x / step));
    },
    [width, step, settle],
  );

  useEffect(() => {
    if (width === 0) return;
    scrollRef.current?.scrollTo({ x: step, animated: false });
    rawRef.current = 1;
  }, [width, step]);

  // Mientras la pantalla se desplaza no avanza solo (su animación pelearía con el scroll)
  const enPausa = useEnPausa();
  useEffect(() => {
    if (width === 0 || enPausa) return;
    let settleTimer: ReturnType<typeof setTimeout> | undefined;
    const timer = setInterval(() => {
      const next = rawRef.current + 1;
      rawRef.current = next;
      scrollRef.current?.scrollTo({ x: next * step, animated: true });
      settleTimer = setTimeout(() => settle(rawRef.current), 500);
    }, AUTOPLAY_MS);
    return () => {
      clearInterval(timer);
      if (settleTimer) clearTimeout(settleTimer);
    };
  }, [width, step, settle, enPausa]);

  return (
    <View
      accessibilityLabel="Carrusel de anuncios de ReLoop"
      style={[estilosBanner.contenedor, { height: alto + ALARGUE_BANNER }]}
      onLayout={onLayout}
    >
      {width > 0 ? (
        <ScrollView
          ref={scrollRef}
          horizontal
          snapToInterval={step}
          snapToAlignment="start"
          decelerationRate="fast"
          disableIntervalMomentum
          showsHorizontalScrollIndicator={false}
          onScroll={alDeslizar}
          scrollEventThrottle={32}
          onMomentumScrollEnd={onScrollEnd}
          contentOffset={{ x: step, y: 0 }}
        >
          {slides.map((slide) => (
            <View
              key={slide.key}
              style={[estilosBanner.anuncio, { width, marginRight: GAP }]}
            >
              <Image
                source={slide.source}
                contentFit="cover"
                transition={0}
                style={IMAGE_STYLE}
              />
              <LinearGradient
                pointerEvents="none"
                colors={VELO_ARRIBA.colores}
                locations={VELO_ARRIBA.posiciones}
                style={[estilosBanner.veloArriba, { height: alto * 0.5 }]}
              />
              <LinearGradient
                pointerEvents="none"
                colors={VELO_ABAJO.colores}
                locations={VELO_ABAJO.posiciones}
                style={[estilosBanner.veloAbajo, { height: alto * 0.4 }]}
              />
              {slide.url ? (
                <PressableScale
                  accessibilityRole="link"
                  accessibilityLabel="Saber más del anuncio"
                  onPress={() => abrirLink(slide.url!)}
                  scaleTo={0.94}
                  hitSlop={8}
                  style={estilosBanner.saberMas}
                >
                  <Text style={estilosBanner.saberMasTexto}>Saber más</Text>
                </PressableScale>
              ) : null}
            </View>
          ))}
        </ScrollView>
      ) : null}

      {/* Puntos: el blanco es el anuncio que se ve */}
      <View pointerEvents="none" style={estilosBanner.puntos}>
        {BANNERS.map((banner, i) => (
          <View
            key={banner.id}
            style={[
              estilosBanner.punto,
              i === index && estilosBanner.puntoActivo,
            ]}
          />
        ))}
      </View>
    </View>
  );
});

const estilosBanner = StyleSheet.create({
  contenedor: {
    marginHorizontal: -SALIDA_LATERAL,
    marginTop: -SUBIDA_BANNER,
    marginBottom: SUBIDA_BANNER - ALARGUE_BANNER - SUBIR_CONTENIDO,
    borderRadius: RADIO,
    overflow: "hidden",
  },
  anuncio: { height: "100%", borderRadius: RADIO, overflow: "hidden" },
  veloArriba: { position: "absolute", top: 0, left: 0, right: 0 },
  veloAbajo: { position: "absolute", bottom: 0, left: 0, right: 0 },
  saberMas: {
    position: "absolute",
    bottom: 28,
    alignSelf: "center",
    height: 38,
    paddingHorizontal: 20,
    borderRadius: 19,
    justifyContent: "center",
    backgroundColor: "rgba(20,20,22,0.62)",
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: "rgba(255,255,255,0.28)",
  },
  saberMasTexto: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    letterSpacing: -0.2,
    color: "#FFFFFF",
  },
  puntos: {
    position: "absolute",
    bottom: 10,
    left: 0,
    right: 0,
    flexDirection: "row",
    justifyContent: "center",
    gap: 6,
  },
  punto: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: "rgba(255,255,255,0.45)",
  },
  puntoActivo: { width: 16, backgroundColor: "#FFFFFF" },
});
