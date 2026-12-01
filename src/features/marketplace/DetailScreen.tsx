import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { LinearGradient } from "expo-linear-gradient";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  useAnimatedStyle,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PressableScale";
import { conSalida } from "@/components/salidaModulo";
import { BackHeader } from "@/components/ui/BackHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { EASE_OUT_CUBIC } from "@/constants/motion";
import { useAbrirChat } from "@/features/chats/hooks/useAbrirChat";
import { useNavegacion } from "@/features/navigation/useNavegacion";
import { AZUL_PEDIR, coloresPedido } from "@/features/pedidos/colores";
import { ListaProductos } from "@/features/pedidos/components/ListaProductos";
import { ResumenPedido } from "@/features/pedidos/components/ResumenPedido";
import { SheetPago } from "@/features/pedidos/components/SheetPago";
import {
  MAX_POR_ITEM,
  formatearDinero,
  type ItemPedido,
} from "@/features/pedidos/formatoPedido";
import { useMandarPedido } from "@/features/pedidos/useMandarPedido";
import { INTER } from "@/features/perfil/editar/editarTema";
import { TarjetaResenas } from "@/features/resenas/components/TarjetaResenas";
import { useResenas } from "@/features/resenas/repositorioResenas";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text } from "@/features/shared/Text";
import { AvatarVendedor } from "./components/AvatarVendedor";
import { EsqueletoDetalle } from "./components/EsqueletoDetalle";
import { GaleriaPublicacion } from "./components/GaleriaPublicacion";
import {
  IconoCategoriaDetalle,
  IconoEstrellaDetalle,
  IconoUbicacionDetalle,
} from "./components/IconosDetalle";
import { categoryFor } from "./data";
import { useProduct } from "./hooks/useProductsByIds";
import { useReportProduct } from "./hooks/useReportProduct";
import { useToggleFavorite } from "./hooks/useToggleFavorite";
import { useMarketplaceState } from "./MarketplaceProvider";
import { allowsProductRating, formatProductPrice } from "./rules";
import type { Product, ProductOption } from "./types";

const MARGEN_LADOS = 18;
const TRANSICION_SUAVE = LinearTransition.duration(260).easing(EASE_OUT_CUBIC);

/** Sin productos guardados, la publicación misma es lo único que se pide */
function opcionesDe(producto: Product): ProductOption[] {
  if (producto.options.length > 0) return producto.options;
  return [
    {
      id: "principal",
      name: producto.name,
      description: "",
      price: producto.price,
      imageUri: producto.imageUri,
      available: producto.availableQuantity,
    },
  ];
}

export function DetailScreen({ productId }: { productId: string }) {
  const insets = useSafeAreaInsets();
  const { styles: tema, isDark } = useAppTheme();
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(isDark ? "light" : "dark");
      return () => setStatusBarStyle(isDark ? "light" : "dark");
    }, [isDark]),
  );
  const c = coloresPedido(isDark);
  const fondo = isDark ? "#111111" : "#FAFAFA";
  /** Los dos azules del botón "Siguiente" (de arriba a abajo) */
  const degradadoSiguiente = ["#4FC0FF", "#1673E8"] as const;
  const { favorites, reported } = useMarketplaceState();
  const toggleFavorite = useToggleFavorite();
  const { back, openThread } = useNavegacion();
  const openChat = useAbrirChat();
  const reportProduct = useReportProduct();
  const { product, loading } = useProduct(productId);
  const conPedido = product ? allowsProductRating(product.category) : false;
  const resenas = useResenas(productId, conPedido);
  const { mandar, enviando } = useMandarPedido();
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [pagando, setPagando] = useState(false);
  const [resenasAbiertas, setResenasAbiertas] = useState(false);
  // El chat del pedido recién mandado: se abre al terminar la ola
  const chatPedido = useRef<string | null>(null);
  const volver = () => conSalida(back);

  const flechaResenas = useAnimatedStyle(() => ({
    transform: [
      {
        rotate: withTiming(resenasAbiertas ? "180deg" : "0deg", {
          duration: 260,
          easing: EASE_OUT_CUBIC,
        }),
      },
    ],
  }));

  if (!product) {
    // Mientras se lee: la forma del detalle (no una ruedita bajo un encabezado)
    if (loading) return <EsqueletoDetalle onBack={volver} />;
    return (
      <View style={tema.fill}>
        <BackHeader title="Publicación" onBack={volver} />
        <EmptyState
          title="No encontramos este producto"
          message="Vuelve al inicio y revisa otras publicaciones."
          icon="search"
        />
      </View>
    );
  }

  const category = categoryFor(product.category);
  const favorite = favorites.includes(product.id);
  const isReported = reported.includes(product.id);
  const price = formatProductPrice(product);
  const seller = { id: product.ownerId, name: product.seller };
  const opciones = opcionesDe(product);
  // Sin productos aparte, lo que se puede pedir es lo que hay disponible
  const maximo =
    product.options.length > 0 ? MAX_POR_ITEM : product.availableQuantity;
  const items: ItemPedido[] = opciones.flatMap((opcion) => {
    const cantidad = cantidades[opcion.id] ?? 0;
    return cantidad > 0
      ? [{ nombre: opcion.name, precio: opcion.price, cantidad }]
      : [];
  });
  const total = items.reduce((s, i) => s + i.precio * i.cantidad, 0);
  const totalResenas = product.reviewCount ?? resenas.length;

  async function enviarPedido(
    metodo: "efectivo" | "transferencia",
    nota: string,
  ) {
    if (!product) return false;
    chatPedido.current = await mandar(product, items, metodo, nota);
    return chatPedido.current !== null;
  }

  // Al terminar la ola baja el drawer; ya abajo, se abre el chat (navegar con el drawer a
  // medio cierre lo dejaba atorado encima de la conversación)
  function alTerminarOla() {
    setPagando(false);
    setCantidades({});
  }

  function alCerrarPago() {
    const chatId = chatPedido.current;
    chatPedido.current = null;
    if (chatId) conSalida(() => openThread(chatId));
  }

  return (
    <View style={[tema.fill, { backgroundColor: fondo }]}>
      <View
        style={[
          styles.barra,
          { paddingTop: insets.top + 6, backgroundColor: fondo },
        ]}
      >
        <View style={styles.accionesCabecera}>
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={volver}
            scaleTo={0.92}
            style={[styles.botonCabecera, { backgroundColor: c.tarjeta }]}
          >
            <Ionicons name="chevron-back" size={22} color={c.texto} />
          </PressableScale>
        </View>
        {product.isMine ? null : (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={
              isReported ? "Publicación reportada" : "Reportar publicación"
            }
            accessibilityState={{ disabled: isReported }}
            disabled={isReported}
            onPress={() => reportProduct(product)}
            scaleTo={0.9}
            style={styles.botonReportar}
          >
            <Ionicons
              name="flag"
              size={21}
              color={c.texto}
              style={isReported ? styles.reportado : null}
            />
          </PressableScale>
        )}
        <View
          pointerEvents="none"
          style={[
            styles.tituloBarra,
            { top: insets.top + 6, height: 42 },
          ]}
        >
          <Text
            accessibilityRole="header"
            style={[INTER.semibold, styles.tituloBarraTexto, { color: c.texto }]}
          >
            Pedir
          </Text>
        </View>
      </View>
      <ScrollView
        style={tema.fill}
        contentContainerStyle={[
          styles.contenido,
          {
            paddingBottom:
              Math.max(insets.bottom + 24, 28) +
              (conPedido && !product.isMine ? 112 : 0),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.vendedor}>
          <AvatarVendedor
            ownerId={product.ownerId}
            fallbackName={product.seller}
            size={40}
          />
          <View style={styles.vendedorTexto}>
            <Text
              numberOfLines={1}
              style={[
                INTER.semibold,
                styles.nombreVendedor,
                { color: c.texto },
              ]}
            >
              {product.seller}
            </Text>
            <Text
              style={[
                INTER.regular,
                styles.etiquetaVendedor,
                { color: c.suave },
              ]}
            >
              Vendedor
            </Text>
          </View>
        </View>

        <View style={styles.portada}>
          <GaleriaPublicacion
            imagenes={product.images}
            categoria={product.category}
            favorito={favorite}
            onFavorito={() => toggleFavorite(product.id)}
            estilo={styles.foto}
          />
        </View>

        <View style={styles.info}>
          <View style={styles.filaTitulo}>
            <Text style={[INTER.semibold, styles.titulo, { color: c.texto }]}>
              {product.name}
            </Text>
            {price ? (
              <Text
                numberOfLines={1}
                style={[INTER.semibold, styles.precio, { color: c.texto }]}
              >
                {price}
              </Text>
            ) : null}
          </View>
          <View style={styles.filaDetalles}>
            {conPedido ? (
              <View style={[styles.detalle, styles.detalleInicio]}>
                <IconoEstrellaDetalle size={17} color="#FFB800" />
                <Text style={[INTER.regular, styles.detalleTexto, { color: c.texto }]}>
                  {(product.rating ?? 0).toFixed(1)}
                  {totalResenas > 0 ? ` (${totalResenas})` : ""}
                </Text>
              </View>
            ) : null}
            <View style={[styles.detalle, styles.detalleCentro]}>
              <IconoCategoriaDetalle size={17} color={c.texto} />
              <Text
                numberOfLines={1}
                style={[INTER.regular, styles.detalleTexto, { color: c.texto }]}
              >
                {category.label}
              </Text>
            </View>
            {product.ubicacion ? (
              <View style={[styles.detalle, styles.detalleFinal]}>
                <IconoUbicacionDetalle size={17} color="#FF4D67" />
                <Text
                  numberOfLines={1}
                  style={[INTER.regular, styles.detalleTexto, { color: c.texto }]}
                >
                  {product.ubicacion}
                </Text>
              </View>
            ) : null}
          </View>
        </View>

        <View style={styles.bloque}>
          <Text style={[INTER.semibold, styles.subtitulo, { color: c.texto }]}>
            Descripción
          </Text>
          <Text style={[INTER.regular, styles.descripcion, { color: c.suave }]}>
            {product.description}
          </Text>
        </View>

        {conPedido ? (
          <>
            {product.isMine ? null : (
              <>
                <View style={styles.seccionProductos}>
                  <Text
                    style={[INTER.semibold, styles.subtitulo, { color: c.texto }]}
                  >
                    {product.options.length > 0
                      ? "Elige tus productos"
                      : "Elige la cantidad"}
                  </Text>
                  <Text style={[INTER.regular, styles.ayuda, { color: c.suave }]}>
                    {product.options.length > 0
                      ? "Selecciona las opciones que quieres pedir."
                      : `${product.availableQuantity} disponibles`}
                  </Text>
                </View>
                <ListaProductos
                  opciones={opciones}
                  cantidades={cantidades}
                  maximo={maximo}
                  onCambiar={(id, cantidad) =>
                    setCantidades((actual) => ({ ...actual, [id]: cantidad }))
                  }
                />
                <ResumenPedido items={items} />
              </>
            )}

            <Animated.View
              layout={TRANSICION_SUAVE}
              style={styles.pestanaContenedor}
            >
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                  resenasAbiertas ? "Ocultar reseñas" : "Ver reseñas"
                }
                accessibilityState={{ expanded: resenasAbiertas }}
                onPress={() => setResenasAbiertas((valor) => !valor)}
                style={styles.pestanaFila}
              >
                <Text
                  style={[
                    INTER.semibold,
                    styles.pestanaTitulo,
                    { color: c.texto },
                  ]}
                >
                  Reseñas{totalResenas > 0 ? ` (${totalResenas})` : ""}
                </Text>
                <Animated.View style={flechaResenas}>
                  <Ionicons name="chevron-down" size={18} color={c.texto} />
                </Animated.View>
              </Pressable>

              {resenasAbiertas ? (
                <Animated.View
                  entering={FadeIn.duration(240).easing(EASE_OUT_CUBIC)}
                  exiting={FadeOut.duration(160).easing(EASE_OUT_CUBIC)}
                  style={styles.pestanaContenido}
                >
                  <TarjetaResenas
                    resenas={resenas}
                    promedio={product.rating}
                    total={product.reviewCount}
                  />
                </Animated.View>
              ) : null}
            </Animated.View>
          </>
        ) : product.isMine ? null : (
          // Donaciones, intercambios y adopciones: chat y pedir, del mismo tamaño
          <View style={styles.botones}>
            <PressableScale
              accessibilityRole="button"
              onPress={() => openChat(seller)}
              scaleTo={0.97}
              style={[styles.boton, { backgroundColor: c.neutro }]}
            >
              <Text
                style={[INTER.semibold, styles.botonTexto, { color: c.texto }]}
              >
                Chat
              </Text>
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              onPress={() => openChat(seller, product)}
              scaleTo={0.97}
              style={[styles.boton, styles.botonAzul]}
            >
              <Text style={[INTER.semibold, styles.botonAzulTexto]}>Pedir</Text>
            </PressableScale>
          </View>
        )}
      </ScrollView>

      {conPedido && !product.isMine ? (
        <View
          style={[
            styles.pie,
            { paddingBottom: Math.max(insets.bottom, 12) },
          ]}
        >
          <View
            style={[
              styles.pieTarjeta,
              { backgroundColor: c.tarjeta, borderColor: c.linea },
            ]}
          >
            <View style={styles.total}>
              <Text style={[INTER.regular, styles.etiquetaTotal, { color: c.suave }]}>
                Total
              </Text>
              <Text style={[INTER.semibold, styles.valorTotal, { color: c.texto }]}>
                {formatearDinero(total)}
              </Text>
            </View>
            <PressableScale
              accessibilityRole="button"
              accessibilityState={{ disabled: items.length === 0 }}
              disabled={items.length === 0}
              onPress={() => setPagando(true)}
              scaleTo={0.97}
              style={[
                styles.botonSiguiente,
                { opacity: items.length === 0 ? 0.5 : 1 },
              ]}
            >
              <LinearGradient
                colors={degradadoSiguiente}
                style={StyleSheet.absoluteFill}
              />
              <Ionicons name="bag-handle-outline" size={19} color="#FFFFFF" />
              <Text style={[INTER.semibold, styles.textoSiguiente]}>
                Siguiente
              </Text>
            </PressableScale>
          </View>
        </View>
      ) : null}

      {conPedido ? (
        <SheetPago
          visible={pagando}
          isDark={isDark}
          total={total}
          enviando={enviando}
          onClose={() => setPagando(false)}
          onEnviar={enviarPedido}
          onEnviado={alTerminarOla}
          onCerrado={alCerrarPago}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  contenido: {
    paddingHorizontal: MARGEN_LADOS,
    paddingTop: 8,
    gap: 16,
  },
  barra: {
    paddingHorizontal: MARGEN_LADOS,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingBottom: 8,
    zIndex: 1,
  },
  accionesCabecera: { flexDirection: "row", alignItems: "center", gap: 4 },
  tituloBarra: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  botonCabecera: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
    elevation: 2,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
  },
  tituloBarraTexto: { textAlign: "center", fontSize: 18 },
  portada: { borderRadius: 24, overflow: "hidden" },
  foto: { aspectRatio: 0.96, borderRadius: 24 },
  info: { gap: 12 },
  filaTitulo: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  titulo: { flex: 1, fontSize: 21, lineHeight: 27 },
  botonReportar: {
    width: 42,
    height: 42,
    alignItems: "center",
    justifyContent: "center",
  },
  precio: { fontSize: 16.5, flexShrink: 0 },
  vendedor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 42,
  },
  vendedorTexto: { flex: 1, gap: 2 },
  nombreVendedor: { fontSize: 14.5 },
  etiquetaVendedor: { fontSize: 12 },
  filaDetalles: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
  },
  detalle: {
    flex: 1,
    minWidth: 0,
    flexDirection: "row",
    alignItems: "center",
    gap: 5,
  },
  detalleInicio: { justifyContent: "flex-start" },
  detalleCentro: { justifyContent: "center" },
  detalleFinal: { justifyContent: "flex-end" },
  reportado: { opacity: 0.5 },
  detalleTexto: { flexShrink: 1, fontSize: 13.5 },
  bloque: { gap: 6, marginTop: 4 },
  subtitulo: { fontSize: 16 },
  descripcion: { fontSize: 14.5, lineHeight: 22 },
  seccionProductos: { gap: 3, marginTop: 2 },
  ayuda: { fontSize: 13 },
  pestanaContenedor: { overflow: "hidden", marginTop: 4 },
  pestanaFila: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 10,
  },
  pestanaTitulo: { fontSize: 16 },
  pestanaContenido: { paddingTop: 4, paddingBottom: 8 },
  botones: { flexDirection: "row", gap: 12, marginTop: 4 },
  boton: {
    flex: 1,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  botonTexto: { fontSize: 15.5 },
  botonAzul: {
    backgroundColor: AZUL_PEDIR,
    height: 52,
    borderRadius: 26,
    alignItems: "center",
    justifyContent: "center",
  },
  botonAzulTexto: { color: "#FFFFFF", fontSize: 15.5 },
  pie: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: MARGEN_LADOS,
    paddingTop: 10,
  },
  pieTarjeta: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 12,
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderWidth: 1,
    borderRadius: 30,
    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  total: { flex: 1, gap: 1 },
  etiquetaTotal: { fontSize: 12.5 },
  valorTotal: { fontSize: 21 },
  botonSiguiente: {
    minWidth: 142,
    height: 50,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    paddingHorizontal: 16,
    borderRadius: 25,
    overflow: "hidden",
  },
  textoSiguiente: { color: "#FFFFFF", fontSize: 15 },
});
