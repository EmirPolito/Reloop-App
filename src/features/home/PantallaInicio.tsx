import { memo, useCallback, useEffect, useMemo, useRef } from "react";
import { Platform, StyleSheet, View } from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { scheduleOnRN } from "react-native-worklets";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import {
  BloqueoScrollContext,
  esScrollAnidado,
  useBloqueoScroll,
} from "@/components/bloqueoScroll";
import { PausaBrilloContext } from "@/components/ui/InsigniaPremium";
import { TRANSICION_MODULO } from "@/constants/animaciones";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { ResultadosUsuarios } from "@/features/busqueda/components/ResultadosUsuarios";
import { modoDeBusqueda } from "@/features/busqueda/logica/modoBusqueda";
import { precargarPortadasBusqueda } from "@/features/busqueda/logica/precargaPortadas";
import { filterProducts } from "@/features/marketplace/logica/filtrosInicio";
import { useToggleFavorite } from "@/features/marketplace/hooks/useAlternarFavorito";
import {
  useMarketplaceActions,
  useMarketplaceState,
} from "@/features/marketplace/logica/ProveedorPublicaciones";
import { UNIVERSIDAD_PROPIA } from "@/features/marketplace/logica/universidades";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { useDuenosPremium } from "@/features/premium/hooks/useMembresia";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { useProductCardWidth } from "@/hooks/useAnchoTarjetaPublicacion";
import { ALTO_CABECERA, CabeceraInicio } from "./1-cabecera";
import { BuscadorInicio } from "./2-buscador";
import { ALTO_CURVA, CategoriasInicio, CurvaZonaGris } from "./3-categorias";
import { AnunciosInicio } from "./4-anuncios";
import { TituloSeccion } from "./5-titulo";
import {
  AvisoError,
  AvisoSinPublicaciones,
  FilaDestacadas,
  FilaPublicaciones,
  TransicionFiltroContext,
} from "./6-filas";
import { EsqueletoInicio } from "./7-esqueleto";
import { coloresInicio, useEstilosInicio } from "./estilos";
import {
  buildHomeFeedRows,
  buildUserSearchRows,
  homeRowKey,
  type HomeFeedRow,
} from "./logica/filasInicio";

/** Aire arriba de los resultados de personas (modo "@"), que no llevan la parte de arriba */
const ESPACIO_ARRIBA_PERSONAS = 12;

/**
 * Pantalla de inicio: el header fijo (logo y campana) y, debajo, una sola lista: el buscador
 * en blanco y, desde la curva, la zona gris con las categorías, los anuncios, el título de la
 * sección y las publicaciones, que pasan por debajo del header (ver `README.md`). Las
 * pestañas siguen montadas al navegar, así que conserva el scroll.
 */
export const PantallaInicio = memo(function PantallaInicio() {
  const { isDark } = useAppTheme();
  const estilos = useEstilosInicio();
  const c = coloresInicio(isDark);
  const {
    products: todos,
    status,
    favorites,
    filters,
    universidad,
  } = useMarketplaceState();
  const { toggleCategory, reload } = useMarketplaceActions();
  const toggleFavorite = useToggleFavorite();
  const { openProduct, openUserProfile, openSearch } = useNavegacion();
  const cardWidth = useProductCardWidth(2);
  // La pestaña llega hasta arriba del todo: la lista deja libre la barra de estado
  const { top: arriba } = useSafeAreaInsets();
  // La búsqueda se abre desde aquí: sus portadas quedan listas en memoria desde antes
  useEffect(() => {
    void precargarPortadasBusqueda();
  }, []);

  const busqueda = modoDeBusqueda(filters.query);
  const buscaUsuarios = busqueda.modo === "usuarios";
  // Solo las de la universidad elegida (las que no dicen cuál son de la propia)
  const products = useMemo(
    () =>
      todos.filter(
        (product) =>
          (product.universidad ?? UNIVERSIDAD_PROPIA) === universidad,
      ),
    [todos, universidad],
  );
  const sinComunidad = universidad !== UNIVERSIDAD_PROPIA;
  // Las publicaciones de quienes tienen Premium van en las destacadas
  const duenos = useMemo(
    () => [...new Set(products.map((product) => product.ownerId))],
    [products],
  );
  const premium = useDuenosPremium(duenos);
  // Con una categoría elegida se esconden los anuncios; al quitarla vuelven
  const rows = useMemo(
    () =>
      buscaUsuarios
        ? buildUserSearchRows(busqueda.termino)
        : buildHomeFeedRows(
            filterProducts(products, filters),
            status,
            premium,
            filters.category === null,
          ),
    [buscaUsuarios, busqueda.termino, products, filters, status, premium],
  );
  const { query, category: activeCategory } = filters;
  // Buscar en un Set es directo (en el arreglo había que recorrerlo por cada tarjeta)
  const favoritos = useMemo(() => new Set(favorites), [favorites]);

  // Mientras se arrastra una fila horizontal (las destacadas), la lista no se mueve
  const { bloqueo, propsBloqueo } = useBloqueoScroll();
  // 1 mientras el dedo o la inercia mueven la lista
  const arrastre = useSharedValue(0);
  // Scroll de la lista (hilo de UI): la transición del header lo sigue
  const scrollY = useSharedValue(0);
  // Los eventos de las filas horizontales (categorías, carruseles) también llegan aquí: se
  // ignoran en todos, o arrastrar una fila pausaba y redibujaba lo de la lista a medio gesto
  const alHacerScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (esScrollAnidado(event)) return;
      scrollY.set(event.contentOffset.y);
    },
    onBeginDrag: (event) => {
      if (esScrollAnidado(event)) return;
      arrastre.set(1);
    },
    onEndDrag: (event) => {
      if (esScrollAnidado(event)) return;
      // En iOS, soltar sin velocidad no genera inercia (ni aviso de que terminó)
      if (Math.abs(event.velocity?.y ?? 0) < 0.05) arrastre.set(0);
    },
    onMomentumBegin: (event) => {
      if (esScrollAnidado(event)) return;
      arrastre.set(1);
    },
    onMomentumEnd: (event) => {
      if (esScrollAnidado(event)) return;
      arrastre.set(0);
    },
  });
  // Mientras la lista o un carrusel se mueven, las animaciones decorativas se detienen
  const pausa = useDerivedValue<number>(() =>
    arrastre.get() === 1 || bloqueo.get() === 1 ? 1 : 0,
  );

  // Al cambiar de categoría: las publicaciones salen (se desvanecen y bajan), se aplica el
  // filtro cuando ya no se ven y el contenido nuevo sube suave a su lugar
  const reducido = useReducedMotion();
  const filtro = useSharedValue(1);
  const filtrando = useRef(false);
  const elegirCategoria = useCallback(
    (category: CategoryId) => {
      if (reducido) {
        toggleCategory(category);
        return;
      }
      filtrando.current = true;
      filtro.set(
        withTiming(0, TRANSICION_MODULO.salida, (terminada) => {
          if (terminada) scheduleOnRN(toggleCategory, category);
        }),
      );
    },
    [reducido, filtro, toggleCategory],
  );
  // Ya con el filtro aplicado (la lista nueva dibujada), entra
  useEffect(() => {
    if (!filtrando.current) return;
    filtrando.current = false;
    filtro.set(withTiming(1, TRANSICION_MODULO.entrada));
  }, [activeCategory, filtro]);

  // Cada tipo de fila tiene su componente memorizado: aunque esta función se cree de nuevo,
  // las filas que no cambiaron no se vuelven a dibujar
  const renderItem = useCallback(
    ({ item }: { item: HomeFeedRow }) => {
      switch (item.type) {
        case "intro":
          // La parte blanca: el buscador y, al pie, la curva donde empieza la zona gris
          return (
            <View style={[styles.arriba, { backgroundColor: c.arriba }]}>
              <BuscadorInicio onBuscar={openSearch} />
              <CurvaZonaGris />
            </View>
          );
        case "categories":
          return (
            <CategoriasInicio
              activeCategory={activeCategory}
              onToggleCategory={elegirCategoria}
            />
          );
        case "banner":
          return <AnunciosInicio />;
        case "sectionTitle":
          return (
            <TituloSeccion activeCategory={activeCategory} count={item.count} />
          );
        case "users":
          return (
            <ResultadosUsuarios
              termino={item.term}
              isDark={isDark}
              onOpenUser={openUserProfile}
            />
          );
        case "loading":
          return <EsqueletoInicio cardWidth={cardWidth} />;
        case "error":
          return <AvisoError onReintentar={reload} />;
        case "empty":
          return (
            <AvisoSinPublicaciones
              universidad={universidad}
              sinComunidad={sinComunidad}
              query={query}
              activeCategory={activeCategory}
            />
          );
        case "featured":
          return (
            <FilaDestacadas
              products={item.products}
              favoritos={favoritos}
              onOpen={openProduct}
              onOpenSeller={openUserProfile}
              onToggleFavorite={toggleFavorite}
            />
          );
        case "products":
          return (
            <FilaPublicaciones
              products={item.products}
              cardWidth={cardWidth}
              favoritos={favoritos}
              onOpen={openProduct}
              onOpenSeller={openUserProfile}
              onToggleFavorite={toggleFavorite}
            />
          );
      }
    },
    [
      isDark,
      c.arriba,
      openSearch,
      activeCategory,
      query,
      sinComunidad,
      universidad,
      cardWidth,
      favoritos,
      openProduct,
      openUserProfile,
      toggleFavorite,
      elegirCategoria,
      reload,
    ],
  );

  return (
    <BloqueoScrollContext.Provider value={bloqueo}>
      <PausaBrilloContext.Provider value={pausa}>
        <TransicionFiltroContext.Provider value={filtro}>
          <View style={[styles.pantalla, { backgroundColor: c.arriba }]}>
            {/* Abajo, el gris de la zona de abajo: al estirar la lista al final no se ve blanco */}
            <View
              pointerEvents="none"
              style={[styles.mitadAbajo, { backgroundColor: c.abajo }]}
            />
            <Animated.FlatList
              animatedProps={propsBloqueo}
              // Empieza debajo de la hora (lo que pasa por ahí se recorta); el header fijo va
              // encima y el contenido pasa por debajo de él
              style={[estilos.lista, { marginTop: arriba }]}
              data={rows}
              keyExtractor={homeRowKey}
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={[
                estilos.contenido,
                styles.contenido,
                {
                  backgroundColor: c.abajo,
                  // Sin la parte de arriba (modo "@"), lo primero queda debajo del header
                  paddingTop: buscaUsuarios
                    ? ALTO_CABECERA + ESPACIO_ARRIBA_PERSONAS
                    : 0,
                },
              ]}
              onScroll={alHacerScroll}
              scrollEventThrottle={16}
              renderItem={renderItem}
              initialNumToRender={6}
              maxToRenderPerBatch={4}
              windowSize={7}
              // En iOS recortar las vistas fuera de pantalla da parpadeos con tarjetas que
              // tienen su propio scroll; en Android sí ayuda (es lo que hace por defecto)
              removeClippedSubviews={Platform.OS === "android"}
            />
            <CabeceraInicio scrollY={scrollY} arriba={arriba} />
          </View>
        </TransicionFiltroContext.Provider>
      </PausaBrilloContext.Provider>
    </BloqueoScrollContext.Provider>
  );
});

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  mitadAbajo: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: 0,
    height: "50%",
  },
  // Lo corto (cargando, sin publicaciones) también llena de gris hasta abajo
  contenido: { flexGrow: 1 },
  // Hasta las orillas, con el margen de la lista por dentro. Arriba deja el lugar del header
  // fijo (en blanco: al estirar la lista hacia abajo no se ve una franja gris)
  arriba: {
    marginHorizontal: -16,
    paddingHorizontal: 16,
    paddingTop: ALTO_CABECERA,
    paddingBottom: ALTO_CURVA + 22,
  },
});
