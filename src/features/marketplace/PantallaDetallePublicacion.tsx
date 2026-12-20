import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import {
  IconoCorazon,
  IconoCorazonRelleno,
} from "@/components/iconos/iconosPublicacion";
import { conSalida } from "@/components/salidaModulo";
import { BackHeader } from "@/components/ui/CabeceraRegreso";
import { BotonBarra, LADO_BOTON_BARRA } from "@/components/ui/BotonBarra";
import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";
import { EmptyState } from "@/components/ui/EstadoVacio";
import { useAbrirChat } from "@/features/chats/hooks/useAbrirChat";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { AZUL_PEDIR, coloresPedido } from "@/features/pedidos/logica/colores";
import { ListaProductos } from "@/features/pedidos/components/ListaProductos";
import { SheetPago } from "@/features/pedidos/components/SheetPago";
import {
  formatearDinero,
  type ItemPedido,
} from "@/features/pedidos/logica/formatoPedido";
import { useMandarPedido } from "@/features/pedidos/hooks/useMandarPedido";
import { INTER } from "@/features/perfil/editar/editarTema";
import { TarjetaResenas } from "@/features/resenas/components/TarjetaResenas";
import { useResenas } from "@/features/resenas/logica/repositorioResenas";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { AvatarVendedor } from "./components/AvatarVendedor";
import { EsqueletoDetalle } from "./components/EsqueletoDetalle";
import { GaleriaPublicacion } from "./components/GaleriaPublicacion";
import {
  IconoCategoriaDetalle,
  IconoEstrellaDetalle,
  IconoFlechaDerecha,
  IconoReportarDetalle,
  IconoUbicacionDetalle,
} from "./components/IconosDetalle";
import { categoryFor } from "./logica/categorias";
import { useProduct } from "./hooks/usePublicacionesPorId";
import { useReportProduct } from "./hooks/useReportarPublicacion";
import { useToggleFavorite } from "./hooks/useAlternarFavorito";
import { useMarketplaceState } from "./logica/ProveedorPublicaciones";
import { allowsProductRating } from "./logica/reglasPublicacion";
import type { Product, ProductOption } from "./logica/tipos";

const MARGEN_LADOS = 18;
/** El azul del botón de la bolsa */
const AZUL_BOLSA = "#2B8FF7";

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
  const fondo = isDark ? "#111111" : "#F2F2F4";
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
  // El chat del pedido recién mandado: se abre al terminar la ola
  const chatPedido = useRef<string | null>(null);
  const volver = () => conSalida(back);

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
  const seller = { id: product.ownerId, name: product.seller };
  const opciones = opcionesDe(product);
  // Sin productos aparte, lo que se puede pedir es lo que hay disponible
  const maximo = product.availableQuantity;
  const items: ItemPedido[] = opciones.flatMap((opcion) => {
    const cantidad = cantidades[opcion.id] ?? 0;
    return cantidad > 0
      ? [
          {
            opcionId: opcion.id,
            nombre: opcion.name,
            precio: opcion.price,
            cantidad,
          },
        ]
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
      <ScrollView
        // Empieza bajo la hora y deja ver lo que sale de él: si pasara por detrás de la hora,
        // iOS 26 le pone su neblina blanca encima (igual que el anuncio del inicio)
        style={[tema.fill, { marginTop: insets.top, overflow: "visible" }]}
        contentContainerStyle={[
          styles.contenido,
          {
            paddingBottom:
              Math.max(insets.bottom + 24, 28) +
              // Lo justo para que la barra de pedir no tape lo último (antes 112: sobraba)
              (conPedido && !product.isMine ? 76 : 0),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {/* La barra va dentro del scroll: se va con el contenido, no se queda anclada */}
        <View style={[styles.barra, { paddingTop: 6 }]}>
          <View style={styles.accionesCabecera}>
            {/* El mismo botón de volver que Chats */}
            <BotonBarra etiqueta="Volver" onPress={volver}>
              <View style={styles.flechaVolver}>
                <BackArrowIcon size={28} color={c.texto} />
              </View>
            </BotonBarra>
          </View>
          <View
            pointerEvents="none"
            style={[styles.tituloBarra, { top: 6, height: LADO_BOTON_BARRA }]}
          >
            <AvatarVendedor
              ownerId={product.ownerId}
              fallbackName={product.seller}
              size={42}
            />
          </View>
          {product.isMine ? null : (
            <BotonBarra
              etiqueta={
                isReported ? "Publicación reportada" : "Reportar publicación"
              }
              disabled={isReported}
              onPress={() => reportProduct(product)}
            >
              <IconoReportarDetalle size={24} color={c.texto} />
            </BotonBarra>
          )}
        </View>

        <View style={styles.portada}>
          <GaleriaPublicacion
            imagenes={product.images}
            categoria={product.category}
            favorito={favorite}
            // Con la barra de pedir, el corazón vive en ella
            onFavorito={
              conPedido && !product.isMine
                ? undefined
                : () => toggleFavorite(product.id)
            }
            estilo={styles.foto}
          />
        </View>

        <View
          style={[
            styles.tarjeta,
            styles.tarjetaTitulo,
            { backgroundColor: c.tarjeta },
          ]}
        >
          <View style={styles.tituloDescripcion}>
            <View style={styles.filaTitulo}>
              <Text style={[INTER.semibold, styles.titulo, { color: c.texto }]}>
                {product.name}
              </Text>
              {conPedido ? (
                <View style={styles.calificacion}>
                  <IconoEstrellaDetalle size={16} color="#FFB800" />
                  <Text
                    style={[
                      INTER.medium,
                      styles.calificacionTexto,
                      { color: c.texto },
                    ]}
                  >
                    {(product.rating ?? 0).toFixed(1)}
                  </Text>
                </View>
              ) : null}
            </View>
            {product.description ? (
              <Text
                style={[INTER.regular, styles.descripcion, { color: c.suave }]}
              >
                {product.description}
              </Text>
            ) : null}
          </View>
        </View>

        <View style={styles.filaDetalles}>
          <View
            style={[
              styles.tarjeta,
              styles.detalle,
              { backgroundColor: c.tarjeta },
            ]}
          >
            <View style={styles.detalleEtiqueta}>
              <IconoCategoriaDetalle size={20} color={c.texto} />
              <Text
                style={[
                  INTER.regular,
                  styles.detalleTitulo,
                  { color: c.suave },
                ]}
              >
                Categoría
              </Text>
            </View>
            <Text
              numberOfLines={1}
              style={[INTER.medium, styles.detalleTexto, { color: c.texto }]}
            >
              {category.label}
            </Text>
          </View>
          {product.ubicacion ? (
            <View
              style={[
                styles.tarjeta,
                styles.detalle,
                { backgroundColor: c.tarjeta },
              ]}
            >
              <View style={styles.detalleEtiqueta}>
                <IconoUbicacionDetalle size={20} color="#FF4D67" />
                <Text
                  style={[
                    INTER.regular,
                    styles.detalleTitulo,
                    { color: c.suave },
                  ]}
                >
                  Ubicación
                </Text>
              </View>
              <Text
                numberOfLines={1}
                style={[INTER.medium, styles.detalleTexto, { color: c.texto }]}
              >
                {product.ubicacion}
              </Text>
            </View>
          ) : null}
        </View>

        {conPedido ? (
          <>
            {product.isMine ? null : (
              <>
                <View style={styles.seccionProductos}>
                  <Text
                    style={[INTER.medium, styles.subtitulo, { color: c.texto }]}
                  >
                    Opciones
                  </Text>
                  {product.availableQuantity === 0 ? (
                    <Text
                      style={[INTER.regular, styles.ayuda, { color: c.suave }]}
                    >
                      Sin productos disponibles.
                    </Text>
                  ) : null}
                </View>
                <ListaProductos
                  opciones={opciones}
                  cantidades={cantidades}
                  maximo={maximo}
                  onCambiar={(id, cantidad) =>
                    setCantidades((actual) => ({ ...actual, [id]: cantidad }))
                  }
                />
              </>
            )}

            <View style={styles.seccionResenas}>
              <Text
                accessibilityRole="header"
                style={[INTER.semibold, styles.subtitulo, { color: c.texto }]}
              >
                {totalResenas > 0 ? ` (${totalResenas})` : ""}
              </Text>
              <TarjetaResenas
                resenas={resenas}
                promedio={product.rating}
                total={product.reviewCount}
              />
            </View>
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
          // Más abajo: se mete un poco en la zona segura de abajo
          style={[
            styles.pie,
            { paddingBottom: Math.max(insets.bottom - 12, 10) },
          ]}
        >
          <View style={[styles.pieTarjeta, { backgroundColor: c.tarjeta }]}>
            {/* El total de lo elegido ($0.00 sin nada), sin la palabra "Total" */}
            <View style={styles.total}>
              <Text
                style={[INTER.semibold, styles.valorTotal, { color: c.texto }]}
              >
                {formatearDinero(total)}
              </Text>
            </View>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel={
                favorite ? "Quitar de favoritos" : "Agregar a favoritos"
              }
              accessibilityState={{ selected: favorite }}
              onPress={() => toggleFavorite(product.id)}
              scaleTo={0.88}
              style={styles.botonCorazon}
            >
              {favorite ? (
                <IconoCorazonRelleno size={28} color="#FF2D55" />
              ) : (
                <IconoCorazon size={28} color={c.texto} />
              )}
            </PressableScale>
            <PressableScale
              accessibilityRole="button"
              accessibilityLabel="Siguiente"
              accessibilityState={{ disabled: items.length === 0 }}
              disabled={items.length === 0}
              onPress={() => setPagando(true)}
              scaleTo={0.97}
              style={[
                styles.botonSiguiente,
                { opacity: items.length === 0 ? 0.5 : 1 },
              ]}
            >
              <IconoFlechaDerecha size={24} color="#FFFFFF" />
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
    gap: 16,
  },
  barra: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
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
  // Como en Chats: la flecha, un poco a la izquierda para verse centrada
  flechaVolver: { transform: [{ translateX: -1.5 }] },
  tituloBarraTexto: { textAlign: "center", fontSize: 18 },
  // Separada un poco más de la barra de arriba
  portada: { borderRadius: 24, overflow: "hidden", marginTop: 8 },
  foto: { aspectRatio: 1, borderRadius: 24 },
  tarjeta: { borderRadius: 22 },
  tarjetaTitulo: { padding: 16, marginTop: 10 },
  // Escala de todo el módulo: títulos 16, descripciones y etiquetas 14
  titulo: { flex: 1, fontSize: 16, lineHeight: 22 },
  filaTitulo: { flexDirection: "row", alignItems: "flex-start", gap: 8 },
  // Del alto de la línea del título, para quedar centrada con su primer renglón
  calificacion: {
    height: 22,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  calificacionTexto: { fontSize: 14 },

  filaDetalles: { flexDirection: "row", gap: 14 },
  detalle: { flex: 1, minWidth: 0, gap: 10, padding: 16 },
  detalleEtiqueta: { flexDirection: "row", alignItems: "center", gap: 6 },
  detalleTitulo: { fontSize: 14 },
  detalleTexto: { fontSize: 15 },

  tituloDescripcion: { gap: 4 },
  // Del mismo tamaño que lo de debajo de Categoría y Ubicación
  subtitulo: { fontSize: 15 },
  descripcion: { fontSize: 14, lineHeight: 20 },
  // Menos aire bajo el título: las opciones quedan pegadas a él
  seccionProductos: { gap: 4, marginTop: 14, marginBottom: -4 },
  ayuda: { fontSize: 14 },
  seccionResenas: { gap: 14, marginTop: 10 },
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
    minHeight: 64,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 4,
    paddingVertical: 7,
    // Más aire a la izquierda: con las puntas redondas el texto quedaba pegado a la curva
    paddingLeft: 26,
    paddingRight: 13,
    // Sin borde y del todo redonda (rounded-full)
    borderRadius: 999,
    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  total: { flex: 1, gap: 1 },
  // Separado de la bolsa
  botonCorazon: {
    marginRight: 12,
    width: 42,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  valorTotal: { fontSize: 17 },
  // Un solo tono de azul (antes era un degradado de dos)
  botonSiguiente: {
    backgroundColor: AZUL_BOLSA,
    width: 46,
    height: 46,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    borderRadius: 23,
    overflow: "hidden",
  },
});
