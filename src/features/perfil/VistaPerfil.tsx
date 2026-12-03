import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import {
  Animated as AnimatedNativo,
  Platform,
  StyleSheet,
  View,
} from "react-native";
import Animated, {
  Extrapolation,
  interpolate,
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BloqueoScrollContext,
  esScrollAnidado,
  useBloqueoScroll,
} from "@/components/bloqueoScroll";
import { PausaBrilloContext } from "@/components/ui/PremiumBadge";
import type { FeedStatus } from "@/features/marketplace/hooks/useMarketplaceData";
import type { Product } from "@/features/marketplace/types";
import { ALTO_PORTADA, PortadaEstirable } from "./1-portada";
import { ALTO_HEADER, BarraSuperior, RECORRIDO } from "./2-barra-superior";
import { InformacionPerfil } from "./3-informacion";
import { PublicacionesPerfil } from "./4-publicaciones";
import { fondoPerfil } from "./estilos";
import { gradienteCieloPerfil, type DatosPerfil } from "./temasPerfil";

/** Recorrido con el que el título pequeño entra al header */
const ENTRADA_TITULO = 28;
/** Píxeles de anticipación para que el desenfoque y el título salgan un poco antes */
const ADELANTO_HEADER = 22;
/** Margen a los lados de las publicaciones: el mismo de home */
const MARGEN_LATERAL = 16;

/**
 * El perfil (propio y público), al estilo de los perfiles de X (ver `README.md`): la portada
 * se queda arriba y, al hacer scroll, se encoge hasta ser el header y se desenfoca; el nombre
 * entra deslizándose al header cuando el grande pasa por debajo; el avatar se encoge y se
 * esconde tras la portada. Todo sigue al dedo en el hilo de UI.
 */
export function VistaPerfil({
  profile,
  isDark,
  placeholder,
  premium,
  derecha,
  acciones,
  stats,
  onSeguidores,
  publicaciones,
  pie,
}: {
  profile: DatosPerfil;
  isDark: boolean;
  /** Sin foto ni orbe: icono (perfil propio) o iniciales (perfil ajeno) */
  placeholder: "icono" | "iniciales";
  /** Membresía Premium vigente: muestra la insignia junto al nombre */
  premium: boolean;
  /** Botones del header (fijos arriba a la derecha) */
  derecha?: ReactNode;
  /** Debajo de la descripción: Mensaje y Seguir (perfil ajeno) */
  acciones?: ReactNode;
  stats: { publicaciones: number; seguidores: number; reputacion: string };
  /** Al tocar Seguidores: abre la lista de seguidores y seguidos */
  onSeguidores?: () => void;
  publicaciones: {
    items: Product[];
    status: FeedStatus;
    isOwn: boolean;
    onOpen: (productId: string) => void;
  };
  /** Después de las publicaciones (Premium, ajustes y cerrar sesión en el perfil propio) */
  pie?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  const altoPortada = insets.top + ALTO_PORTADA;
  const altoHeader = insets.top + ALTO_HEADER;

  const scrollY = useSharedValue(0);
  // 1 mientras el dedo o la inercia mueven el scroll
  const arrastre = useSharedValue(0);
  // Dónde termina el nombre grande: ahí empieza a entrar el título pequeño
  const finNombre = useSharedValue(Number.MAX_SAFE_INTEGER);
  const [fallaPortada, setFallaPortada] = useState<string | null>(null);
  const esIOS = Platform.OS === "ios";

  // Mientras se arrastran las fotos de la tarjeta grande, el perfil no se mueve
  const { bloqueo, propsBloqueo } = useBloqueoScroll();
  // Los eventos de las filas horizontales (el carrusel de la tarjeta grande) también llegan
  // aquí: se ignoran en todos, no solo en el scroll
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      if (esScrollAnidado(e)) return;
      scrollY.set(e.contentOffset.y);
    },
    onBeginDrag: (e) => {
      if (esScrollAnidado(e)) return;
      arrastre.set(1);
    },
    onEndDrag: (e) => {
      if (esScrollAnidado(e)) return;
      // En iOS, soltar sin velocidad no genera inercia (ni aviso de que terminó)
      if (esIOS && Math.abs(e.velocity?.y ?? 0) < 0.05) arrastre.set(0);
    },
    onMomentumBegin: (e) => {
      if (esScrollAnidado(e)) return;
      arrastre.set(1);
    },
    onMomentumEnd: (e) => {
      if (esScrollAnidado(e)) return;
      arrastre.set(0);
    },
  });
  // Las insignias detienen su brillo mientras algo se mueve: el scroll, el carrusel de la
  // tarjeta grande o el rebote al estirar arriba (si arrancaba ahí, la portada temblaba)
  const desplazando = useDerivedValue<number>(() =>
    arrastre.get() === 1 || bloqueo.get() === 1 || scrollY.get() < 0 ? 1 : 0,
  );

  // Cada animación depende de un valor ya recortado a su rango: fuera de él no cambia y no
  // hay nada que actualizar (con el scroll en crudo se mandarían estilos en cada cuadro)
  const colapso = useDerivedValue(() =>
    Math.min(Math.max(scrollY.get(), 0), RECORRIDO),
  );
  // El header colapsado entra por opacidad al terminar el recorrido
  const headerFijoVisible = useDerivedValue<number>(() =>
    scrollY.get() >= RECORRIDO ? 1 : 0,
  );
  const progresoTitulo = useDerivedValue(() =>
    interpolate(
      scrollY.get(),
      [
        finNombre.get() - altoHeader - ADELANTO_HEADER,
        finNombre.get() - altoHeader - ADELANTO_HEADER + ENTRADA_TITULO,
      ],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  );
  const progresoDesenfoque = useDerivedValue(() =>
    interpolate(
      scrollY.get(),
      [
        finNombre.get() - altoHeader - ENTRADA_TITULO - ADELANTO_HEADER,
        finNombre.get() - altoHeader - ADELANTO_HEADER,
      ],
      [0, 1],
      Extrapolation.CLAMP,
    ),
  );

  // El estiramiento de la portada va con el driver nativo de Animated, conectado al evento
  // de scroll del lado nativo: se aplica en el mismo cuadro que el scroll (con Reanimated,
  // sin su opción nativa que Expo Go no permite, llegaba un cuadro tarde y temblaba)
  const scrollRef = useRef<Animated.ScrollView>(null);
  const [scrollNativo] = useState(() => new AnimatedNativo.Value(0));
  useEffect(() => {
    const vista = scrollRef.current;
    // En web no hay módulo nativo de Animated (lanza error) ni scroll de más hacia abajo
    // que estire la portada: se queda a su escala normal
    if (!vista || Platform.OS === "web") return;
    const enlace = AnimatedNativo.attachNativeEvent(
      vista,
      "onScroll",
      [{ nativeEvent: { contentOffset: { y: scrollNativo } } }],
      undefined,
    );
    return () => enlace.detach();
  }, [scrollNativo]);
  const escalaPortada = useMemo(
    () =>
      scrollNativo.interpolate({
        inputRange: [-altoPortada, 0],
        outputRange: [2, 1],
        extrapolateLeft: "extend",
        extrapolateRight: "clamp",
      }),
    [scrollNativo, altoPortada],
  );

  const cover =
    profile.cover !== null && profile.cover !== fallaPortada
      ? profile.cover
      : null;
  const cielo = gradienteCieloPerfil(profile.color, isDark);
  const alFallarPortada = () => setFallaPortada(profile.cover);

  return (
    <BloqueoScrollContext.Provider value={bloqueo}>
      <PausaBrilloContext.Provider value={desplazando}>
        <View style={{ flex: 1, backgroundColor: fondoPerfil(isDark) }}>
          <Animated.ScrollView
            ref={scrollRef}
            animatedProps={propsBloqueo}
            // El marco del scroll empieza bajo la barra de estado y la portada se dibuja hacia
            // arriba (`overflow: visible`): en iOS 26 la pestaña aplica su efecto de borde
            // (el nublado blanco) al scroll que toca la hora, y así no queda nada debajo de ella
            style={[estilos.scroll, { marginTop: insets.top }]}
            onScroll={onScroll}
            // Sin `scrollEventThrottle`: Animated.ScrollView usa 1 (un evento por cuadro); con
            // 16 las animaciones del header iban a ~60 Hz en pantallas de 120 Hz
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingTop: ALTO_PORTADA,
              paddingBottom: 115,
            }}
          >
            {/* Dentro del scroll y detrás del avatar (que se dibuja después) */}
            <PortadaEstirable
              cover={cover}
              cielo={cielo}
              insetTop={insets.top}
              alto={altoPortada}
              escala={escalaPortada}
              onError={alFallarPortada}
            />

            <InformacionPerfil
              profile={profile}
              isDark={isDark}
              placeholder={placeholder}
              premium={premium}
              stats={stats}
              acciones={acciones}
              onSeguidores={onSeguidores}
              altoPortada={altoPortada}
              colapso={colapso}
              finNombre={finNombre}
            />

            <PublicacionesPerfil
              publicaciones={publicaciones.items}
              perfil={profile}
              status={publicaciones.status}
              isOwn={publicaciones.isOwn}
              isDark={isDark}
              onOpen={publicaciones.onOpen}
              style={estilos.pestanas}
            />

            {pie}
          </Animated.ScrollView>

          <BarraSuperior
            profile={profile}
            premium={premium}
            publicaciones={stats.publicaciones}
            derecha={derecha}
            cover={cover}
            cielo={cielo}
            insetTop={insets.top}
            altoPortada={altoPortada}
            headerFijoVisible={headerFijoVisible}
            progresoDesenfoque={progresoDesenfoque}
            progresoTitulo={progresoTitulo}
            onErrorPortada={alFallarPortada}
          />
        </View>
      </PausaBrilloContext.Provider>
    </BloqueoScrollContext.Provider>
  );
}

const estilos = StyleSheet.create({
  scroll: { flex: 1, overflow: "visible" },
  pestanas: { marginTop: 40, paddingHorizontal: MARGEN_LATERAL },
});
