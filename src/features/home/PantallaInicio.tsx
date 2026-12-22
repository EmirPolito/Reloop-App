import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Platform,
  RefreshControl,
  StyleSheet,
  View,
  type FlatList,
} from "react-native";
import Animated, {
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withSpring,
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
import { EASE_OUT, TRANSICION_MODULO } from "@/constants/animaciones";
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
import { useAnuncios } from "@/features/anuncios/hooks/useAnuncios";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { useProductCardWidth } from "@/hooks/useAnchoTarjetaPublicacion";
import { showErrorAlert } from "@/utils/alertas";
import { ALTO_CABECERA, CabeceraInicio } from "./1-cabecera";
import { ALTO_OLA, OlaHoja } from "./components/OlaHoja";
import { CategoriasInicio } from "./3-categorias";
import { AnunciosInicio } from "./4-anuncios";
import {
  AvisoError,
  AvisoSinPublicaciones,
  FilaDestacadas,
  FilaPublicaciones,
  TituloPublicaciones,
  TransicionFiltroContext,
} from "./6-filas";
import { EsqueletoAnuncios, EsqueletoInicio } from "./7-esqueleto";
import { BotonArriba } from "./components/BotonArriba";
import { JALON_COMPLETO, useRelojHeader } from "./components/FondoInicio";
import { RuedaActualizar } from "./components/RuedaActualizar";
import { coloresInicio, useEstilosInicio } from "./estilos";
import {
  buildHomeFeedRows,
  buildUserSearchRows,
  homeRowKey,
  type HomeFeedRow,
} from "./logica/filasInicio";

/** Aire arriba de los resultados de personas (modo "@"), desde lo más alto de las olas */
const ESPACIO_ARRIBA_PERSONAS = ALTO_OLA + 8;
/** Aire entre lo más alto de las olas de la hoja y lo primero del inicio */
const ESPACIO_ARRIBA = ALTO_OLA + 12;
/** La rueda de actualizar se ve al menos esto: si no, parpadea cuando no hay nada nuevo */
const MINIMO_ACTUALIZANDO_MS = 900;
/** En Android la lista no baja al jalar (no hay hueco): ahí se queda la del sistema */
const CON_RUEDA_PROPIA = Platform.OS === "ios";
/** Lo que la lista se queda abajo mientras se actualiza, para que se vea la rueda */
const HUECO_RUEDA = 52;
const MOVER_HUECO = { duration: 260, easing: EASE_OUT };
/** La flecha de volver arriba sale tras bajar esto y se esconde al regresar (en pantallas) */
const LEJOS_DESDE = 1.5;
const LEJOS_HASTA = 0.8;
/** Volver arriba: la lista se va hacia abajo, aparece arriba y aterriza suave */
const IRSE = { duration: 170, easing: EASE_OUT };
const ATERRIZAR = { duration: 620, dampingRatio: 0.85 };
const CAIDA_SALTO = 40;

/**
 * Pantalla de inicio: el header fijo, sobre azul, y debajo una hoja blanca (negra en oscuro)
 * de esquinas redondeadas con una sola lista: los anuncios, las categorías, los títulos de cada
 * sección y las publicaciones (ver `README.md`). Las pestañas siguen montadas al navegar, así que conserva el scroll.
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
  const { toggleCategory, reload, refresh } = useMarketplaceActions();
  const toggleFavorite = useToggleFavorite();
  const { openProduct, openUserProfile } = useNavegacion();
  const anuncios = useAnuncios();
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
  // Con una categoría elegida siguen en la lista, pero plegados (`visible`); mientras cargan
  // ocupan su lugar con el esqueleto
  const conAnuncios = anuncios === null || anuncios.length > 0;
  const rows = useMemo(
    () =>
      buscaUsuarios
        ? buildUserSearchRows(busqueda.termino)
        : buildHomeFeedRows(
            filterProducts(products, filters),
            status,
            premium,
            conAnuncios,
          ),
    [
      buscaUsuarios,
      busqueda.termino,
      products,
      filters,
      status,
      premium,
      conAnuncios,
    ],
  );
  const { query, category: activeCategory } = filters;
  // Buscar en un Set es directo (en el arreglo había que recorrerlo por cada tarjeta)
  const favoritos = useMemo(() => new Set(favorites), [favorites]);

  // Mientras se arrastra una fila horizontal (las destacadas), la lista no se mueve
  const { bloqueo, propsBloqueo } = useBloqueoScroll();
  // 1 mientras el dedo o la inercia mueven la lista
  const arrastre = useSharedValue(0);
  // El polvo del header: se acelera al jalar para actualizar
  const jalon = useSharedValue(0);
  const actualizando = useSharedValue(0);
  const { reloj, rapidez } = useRelojHeader(jalon, actualizando);
  // Lo que la lista se queda abajo al actualizar. Va ligado a su propio regreso (`jalon` baja de
  // `soltado` a 0): con una animación aparte los dos movimientos se sumaban y brincaba
  const retenida = useSharedValue(0);
  const soltado = useSharedValue(1);
  const hueco = useDerivedValue(
    () =>
      retenida.get() *
      HUECO_RUEDA *
      (1 - Math.min(jalon.get() / soltado.get(), 0.99)),
  );
  const inicioGiro = useSharedValue(0);
  // El salto de volver arriba, y si ya se bajó bastante (1)
  const salto = useSharedValue(0);
  const opacidadSalto = useSharedValue(1);
  const lejos = useSharedValue(0);
  const estiloHueco = useAnimatedStyle(() => ({
    opacity: opacidadSalto.get(),
    transform: [{ translateY: hueco.get() + salto.get() }],
  }));
  const [refrescando, setRefrescando] = useState(false);
  const alActualizar = useCallback(async () => {
    setRefrescando(true);
    actualizando.set(1);
    try {
      await Promise.all([
        // Tras un error la suscripción ya no está viva: hay que volver a abrirla
        status === "error" ? reload() : refresh(),
        new Promise((listo) => setTimeout(listo, MINIMO_ACTUALIZANDO_MS)),
      ]);
    } catch (error) {
      showErrorAlert("No se pudo actualizar", error);
    } finally {
      setRefrescando(false);
      actualizando.set(0);
      retenida.set(withTiming(0, MOVER_HUECO));
    }
  }, [status, reload, refresh, actualizando, retenida]);
  // Los eventos de las filas horizontales (categorías, carruseles) también llegan aquí: se
  // ignoran en todos, o arrastrar una fila pausaba y redibujaba lo de la lista a medio gesto
  const alHacerScroll = useAnimatedScrollHandler({
    onScroll: (event) => {
      if (esScrollAnidado(event)) return;
      const y = event.contentOffset.y;
      jalon.set(Math.max(-y, 0));
      const alto = event.layoutMeasurement.height;
      if (y > alto * LEJOS_DESDE) lejos.set(1);
      else if (y < alto * LEJOS_HASTA) lejos.set(0);
    },
    onBeginDrag: (event) => {
      if (esScrollAnidado(event)) return;
      arrastre.set(1);
    },
    onEndDrag: (event) => {
      if (esScrollAnidado(event)) return;
      // En iOS, soltar sin velocidad no genera inercia (ni aviso de que terminó)
      if (Math.abs(event.velocity?.y ?? 0) < 0.05) arrastre.set(0);
      // Se soltó con la rueda llena: la lista se queda un poco abajo mientras se actualiza
      if (
        CON_RUEDA_PROPIA &&
        actualizando.get() === 0 &&
        -event.contentOffset.y >= JALON_COMPLETO
      ) {
        actualizando.set(1);
        inicioGiro.set(reloj.get());
        soltado.set(-event.contentOffset.y);
        retenida.set(1);
        scheduleOnRN(alActualizar);
      }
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
  // Al plegarse o abrirse los anuncios todo cambia de lugar: se vuelve arriba a la par, donde
  // están las categorías
  const lista = useRef<FlatList<HomeFeedRow>>(null);
  const conCategoria = activeCategory !== null;
  useEffect(() => {
    lista.current?.scrollToOffset({ offset: 0, animated: true });
  }, [conCategoria]);

  // Volver arriba. No se recorre toda la lista: desde muy abajo se verían huecos en blanco
  const aterrizar = useCallback(() => {
    lista.current?.scrollToOffset({ offset: 0, animated: false });
    arrastre.set(0);
    // Un cuadro después: la lista ya está arriba cuando vuelve a verse
    requestAnimationFrame(() => {
      salto.set(-CAIDA_SALTO);
      salto.set(withSpring(0, ATERRIZAR));
      opacidadSalto.set(withTiming(1, IRSE));
    });
  }, [arrastre, salto, opacidadSalto]);
  const volverArriba = useCallback(() => {
    salto.set(withTiming(CAIDA_SALTO, IRSE));
    opacidadSalto.set(
      withTiming(0, IRSE, () => {
        scheduleOnRN(aterrizar);
      }),
    );
  }, [salto, opacidadSalto, aterrizar]);

  // Cada tipo de fila tiene su componente memorizado: aunque esta función se cree de nuevo,
  // las filas que no cambiaron no se vuelven a dibujar
  const renderItem = useCallback(
    ({ item }: { item: HomeFeedRow }) => {
      switch (item.type) {
        case "categories":
          return (
            <CategoriasInicio
              activeCategory={activeCategory}
              onToggleCategory={elegirCategoria}
            />
          );
        case "sectionTitle":
          return <TituloPublicaciones activeCategory={activeCategory} />;
        case "ads":
          if (anuncios === null)
            return activeCategory === null ? <EsqueletoAnuncios /> : null;
          return (
            <AnunciosInicio
              anuncios={anuncios}
              visible={activeCategory === null}
            />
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
              onToggleFavorite={toggleFavorite}
            />
          );
      }
    },
    [
      isDark,
      anuncios,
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
          <View style={[styles.pantalla, { backgroundColor: c.fondo }]}>
            <CabeceraInicio reloj={reloj} rapidez={rapidez} arriba={arriba} />
            <View
              style={[
                styles.hoja,
                {
                  marginTop: arriba + ALTO_CABECERA - ALTO_OLA,
                  backgroundColor: c.fondo,
                },
              ]}
            >
              {CON_RUEDA_PROPIA ? (
                <RuedaActualizar
                  jalon={jalon}
                  hueco={hueco}
                  reloj={reloj}
                  inicioGiro={inicioGiro}
                  margen={ESPACIO_ARRIBA}
                />
              ) : null}
              <Animated.View style={[estilos.lista, estiloHueco]}>
                <Animated.FlatList
                  ref={lista}
                  animatedProps={propsBloqueo}
                  style={estilos.lista}
                  data={rows}
                  keyExtractor={homeRowKey}
                  keyboardShouldPersistTaps="handled"
                  contentContainerStyle={[
                    estilos.contenido,
                    styles.contenido,
                    {
                      paddingTop: buscaUsuarios
                        ? ESPACIO_ARRIBA_PERSONAS
                        : ESPACIO_ARRIBA,
                    },
                  ]}
                  onScroll={alHacerScroll}
                  scrollEventThrottle={16}
                  refreshControl={
                    CON_RUEDA_PROPIA ? undefined : (
                      <RefreshControl
                        refreshing={refrescando}
                        onRefresh={() => void alActualizar()}
                      />
                    )
                  }
                  renderItem={renderItem}
                  initialNumToRender={6}
                  maxToRenderPerBatch={4}
                  windowSize={7}
                  // En iOS recortar las vistas fuera de pantalla da parpadeos con tarjetas que
                  // tienen su propio scroll; en Android sí ayuda (es lo que hace por defecto)
                  removeClippedSubviews={Platform.OS === "android"}
                />
              </Animated.View>
            </View>
            {/* Encima de la hoja: lo que sube se esconde detrás de las olas */}
            <OlaHoja top={arriba + ALTO_CABECERA - ALTO_OLA} />
            <BotonArriba lejos={lejos} onPress={volverArriba} />
          </View>
        </TransicionFiltroContext.Provider>
      </PausaBrilloContext.Provider>
    </BloqueoScrollContext.Provider>
  );
});

const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  // Tapa el azul del header (su borde de arriba son las olas de `OlaHoja`) y recorta ahí la lista
  hoja: { flex: 1, overflow: "hidden" },
  // Lo corto (cargando, sin publicaciones) también llena hasta abajo
  contenido: { flexGrow: 1 },
});
