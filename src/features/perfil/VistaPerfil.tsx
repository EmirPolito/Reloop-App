import type { ReactNode } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  Easing,
  useAnimatedScrollHandler,
  useDerivedValue,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BloqueoScrollContext,
  esScrollAnidado,
  useBloqueoScroll,
} from "@/components/bloqueoScroll";
import { PausaBrilloContext } from "@/components/ui/InsigniaPremium";
import type { FeedStatus } from "@/features/marketplace/hooks/useDatosPublicaciones";
import type { Product } from "@/features/marketplace/logica/tipos";
import { ALTO_PORTADA, PortadaPerfil } from "./1-portada";
import { ALTO_HEADER, BarraSuperior } from "./2-barra-superior";
import { InformacionPerfil } from "./3-informacion";
import { PublicacionesPerfil } from "./4-publicaciones";
import { fondoPerfil } from "./logica/estilos";
import type { DatosPerfil } from "./logica/temasPerfil";

/** Lo que tarda en bajar o subir el header */
const ENTRADA_HEADER = { duration: 120, easing: Easing.out(Easing.cubic) };
/** Margen a los lados de las publicaciones: el mismo de home */
const MARGEN_LATERAL = 16;

/**
 * El perfil (propio y público, ver `README.md`): tres fotos difuminadas de portada, el
 * avatar, el nombre y las píldoras centrados, y las publicaciones. Al hacer scroll, cuando el
 * nombre grande pasa por debajo, baja desde arriba un header sólido con el nombre.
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
  stats: {
    publicaciones: number;
    seguidores: number;
    seguidoresIds: string[];
    seguidosIds: string[];
    reputacion: string;
  };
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
  // Dónde termina el nombre grande: al pasar por ahí baja el header
  const finNombre = useSharedValue(Number.MAX_SAFE_INTEGER);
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
  // tarjeta grande o el rebote al estirar arriba
  const desplazando = useDerivedValue<number>(() =>
    arrastre.get() === 1 || bloqueo.get() === 1 || scrollY.get() < 0 ? 1 : 0,
  );

  // El header no sigue al dedo: a medio recorrido se veía transparente. Solo se sabe si el
  // nombre ya pasó, y entonces baja (o sube) entero y sólido
  const pasoElNombre = useDerivedValue<number>(() =>
    scrollY.get() >= finNombre.get() - altoHeader ? 1 : 0,
  );
  const headerVisible = useDerivedValue<number>(() =>
    withTiming(pasoElNombre.get(), ENTRADA_HEADER),
  );

  return (
    <BloqueoScrollContext.Provider value={bloqueo}>
      <PausaBrilloContext.Provider value={desplazando}>
        <View style={{ flex: 1, backgroundColor: fondoPerfil(isDark) }}>
          <Animated.ScrollView
            animatedProps={propsBloqueo}
            // El marco del scroll empieza bajo la barra de estado (`overflow: visible`): en iOS 26
            // la pestaña aplica su efecto de borde (el nublado blanco) al scroll que toca la hora
            style={[estilos.scroll, { marginTop: insets.top }]}
            onScroll={onScroll}
            // Sin `scrollEventThrottle`: Animated.ScrollView usa 1 (un evento por cuadro); con
            // 16 las animaciones del header iban a ~60 Hz en pantallas de 120 Hz
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{
              paddingBottom: 115,
            }}
          >
            {/* Antes que la información: el avatar se dibuja encima */}
            <PortadaPerfil cover={profile.cover} isDark={isDark} />

            <InformacionPerfil
              profile={profile}
              isDark={isDark}
              placeholder={placeholder}
              premium={premium}
              stats={stats}
              acciones={acciones}
              onSeguidores={onSeguidores}
              altoPortada={altoPortada}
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
            isDark={isDark}
            premium={premium}
            publicaciones={stats.publicaciones}
            derecha={derecha}
            insetTop={insets.top}
            visible={headerVisible}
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
