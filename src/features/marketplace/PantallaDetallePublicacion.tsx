import { useFocusEffect } from "expo-router";
import { setStatusBarStyle } from "expo-status-bar";
import { useCallback, useRef, useState } from "react";
import { ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { conSalida } from "@/components/salidaModulo";
import { BackHeader } from "@/components/ui/CabeceraRegreso";
import { EmptyState } from "@/components/ui/EstadoVacio";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { useAbrirChat } from "@/features/chats/hooks/useAbrirChat";
import { useNavegacion } from "@/features/navigation/hooks/useNavegacion";
import { SheetPago } from "@/features/pedidos/components/SheetPago";
import { useMandarPedido } from "@/features/pedidos/hooks/useMandarPedido";
import type { ItemPedido } from "@/features/pedidos/logica/formatoPedido";
import { useResenas } from "@/features/resenas/logica/repositorioResenas";
import { CabeceraDetalle } from "./1-cabecera";
import { GaleriaDetalle } from "./2-galeria";
import { TituloDetalle } from "./3-titulo";
import { DetallesPublicacion } from "./4-detalles";
import { OpcionesDetalle, opcionesDe } from "./5-opciones";
import { ResenasDetalle } from "./6-resenas";
import { ContactoDetalle } from "./7-contacto";
import { ALTO_BARRA_PEDIDO, BarraPedido } from "./8-barra-pedido";
import { EsqueletoDetalle } from "./components/EsqueletoDetalle";
import { useToggleFavorite } from "./hooks/useAlternarFavorito";
import { useProduct } from "./hooks/usePublicacionesPorId";
import { useReportProduct } from "./hooks/useReportarPublicacion";
import { MARGEN_LADOS_DETALLE } from "./estilosDetalle";
import { useMarketplaceState } from "./logica/ProveedorPublicaciones";
import { allowsProductRating } from "./logica/reglasPublicacion";

/**
 * Detalle de una publicación. Junta las secciones numeradas en el orden en que se ven: en venta
 * y comida, las opciones, las reseñas, la barra para pedir y el pago; en lo demás, chat y pedir.
 */
export function DetailScreen({ productId }: { productId: string }) {
  const insets = useSafeAreaInsets();
  const { styles: tema, isDark } = useAppTheme();
  useFocusEffect(
    useCallback(() => {
      setStatusBarStyle(isDark ? "light" : "dark");
      return () => setStatusBarStyle(isDark ? "light" : "dark");
    }, [isDark]),
  );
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

  const favorite = favorites.includes(product.id);
  const seller = { id: product.ownerId, name: product.seller };
  // La barra para pedir: venta y comida, y no en lo propio
  const conBarra = conPedido && !product.isMine;
  const items: ItemPedido[] = opcionesDe(product).flatMap((opcion) => {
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
              // Lo justo para que la barra de pedir no tape lo último
              (conBarra ? ALTO_BARRA_PEDIDO : 0),
          },
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <CabeceraDetalle
          product={product}
          reportado={reported.includes(product.id)}
          onVolver={volver}
          onReportar={() => reportProduct(product)}
        />
        <GaleriaDetalle
          product={product}
          favorito={favorite}
          // Con la barra de pedir, el corazón vive en ella
          onFavorito={conBarra ? undefined : () => toggleFavorite(product.id)}
        />
        <TituloDetalle product={product} conCalificacion={conPedido} />
        <DetallesPublicacion product={product} />

        {conPedido ? (
          <>
            {product.isMine ? null : (
              <OpcionesDetalle
                product={product}
                cantidades={cantidades}
                onCambiar={(id, cantidad) =>
                  setCantidades((actual) => ({ ...actual, [id]: cantidad }))
                }
              />
            )}
            <ResenasDetalle product={product} resenas={resenas} />
          </>
        ) : product.isMine ? null : (
          <ContactoDetalle
            onChat={() => openChat(seller)}
            onPedir={() => openChat(seller, product)}
          />
        )}
      </ScrollView>

      {conBarra ? (
        <BarraPedido
          total={total}
          favorito={favorite}
          onFavorito={() => toggleFavorite(product.id)}
          puedeSeguir={items.length > 0}
          onSeguir={() => setPagando(true)}
        />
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
    paddingHorizontal: MARGEN_LADOS_DETALLE,
    gap: 16,
  },
});
