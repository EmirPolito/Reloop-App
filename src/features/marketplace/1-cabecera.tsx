import { StyleSheet, View } from "react-native";

import { BotonBarra, LADO_BOTON_BARRA } from "@/components/ui/BotonBarra";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { BackArrowIcon } from "@/features/chats/components/IconosConversacion";
import { coloresPedido } from "@/features/pedidos/logica/colores";
import { AvatarVendedor } from "./components/AvatarVendedor";
import { IconoReportarDetalle } from "./components/IconosDetalle";
import type { Product } from "./logica/tipos";

/**
 * Arriba: volver a la izquierda, el avatar de quien vende al centro y reportar a la derecha
 * (no en lo propio). Va dentro del scroll: se va con el contenido, no se queda anclada.
 */
export function CabeceraDetalle({
  product,
  reportado,
  onVolver,
  onReportar,
}: {
  product: Product;
  reportado: boolean;
  onVolver: () => void;
  onReportar: () => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  return (
    <View style={styles.barra}>
      <View style={styles.acciones}>
        {/* El mismo botón de volver que Chats */}
        <BotonBarra etiqueta="Volver" onPress={onVolver}>
          <View style={styles.flechaVolver}>
            <BackArrowIcon size={28} color={c.texto} />
          </View>
        </BotonBarra>
      </View>
      <View pointerEvents="none" style={styles.centro}>
        <AvatarVendedor
          ownerId={product.ownerId}
          fallbackName={product.seller}
          size={42}
        />
      </View>
      {product.isMine ? null : (
        <BotonBarra
          etiqueta={
            reportado ? "Publicación reportada" : "Reportar publicación"
          }
          disabled={reportado}
          onPress={onReportar}
        >
          <IconoReportarDetalle size={24} color={c.texto} />
        </BotonBarra>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  barra: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingTop: 6,
    zIndex: 1,
  },
  acciones: { flexDirection: "row", alignItems: "center", gap: 4 },
  // Centrado en la barra, sin importar el ancho de los botones
  centro: {
    position: "absolute",
    top: 6,
    left: 0,
    right: 0,
    height: LADO_BOTON_BARRA,
    alignItems: "center",
    justifyContent: "center",
  },
  // Como en Chats: la flecha, un poco a la izquierda para verse centrada
  flechaVolver: { transform: [{ translateX: -1.5 }] },
});
