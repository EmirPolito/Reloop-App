import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { PressableScale } from "@/components/PresionableEscala";
import {
  IconoCorazon,
  IconoCorazonRelleno,
} from "@/components/iconos/iconosPublicacion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { coloresPedido } from "@/features/pedidos/logica/colores";
import { formatearDinero } from "@/features/pedidos/logica/formatoPedido";
import { INTER } from "@/features/perfil/editar/editarTema";
import { IconoFlechaDerecha } from "./components/IconosDetalle";
import { MARGEN_LADOS_DETALLE } from "./estilosDetalle";

/** El azul del botón de seguir */
const AZUL_SEGUIR = "#2B8FF7";

/**
 * La barra flotante de abajo (venta y comida, no en lo propio): el total de lo elegido
 * ($0.00 sin nada, sin la palabra "Total"), el corazón y la flecha que abre el pago.
 */
export function BarraPedido({
  total,
  favorito,
  onFavorito,
  puedeSeguir,
  onSeguir,
}: {
  total: number;
  favorito: boolean;
  onFavorito: () => void;
  puedeSeguir: boolean;
  onSeguir: () => void;
}) {
  const insets = useSafeAreaInsets();
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  return (
    <View
      // Más abajo: se mete un poco en la zona segura de abajo
      style={[styles.pie, { paddingBottom: Math.max(insets.bottom - 12, 10) }]}
    >
      <View style={[styles.tarjeta, { backgroundColor: c.tarjeta }]}>
        <View style={styles.total}>
          <Text style={[INTER.semibold, styles.valorTotal, { color: c.texto }]}>
            {formatearDinero(total)}
          </Text>
        </View>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel={
            favorito ? "Quitar de favoritos" : "Agregar a favoritos"
          }
          accessibilityState={{ selected: favorito }}
          onPress={onFavorito}
          scaleTo={0.88}
          style={styles.botonCorazon}
        >
          {favorito ? (
            <IconoCorazonRelleno size={28} color="#FF2D55" />
          ) : (
            <IconoCorazon size={28} color={c.texto} />
          )}
        </PressableScale>
        <PressableScale
          accessibilityRole="button"
          accessibilityLabel="Siguiente"
          accessibilityState={{ disabled: !puedeSeguir }}
          disabled={!puedeSeguir}
          onPress={onSeguir}
          scaleTo={0.97}
          style={[styles.botonSeguir, { opacity: puedeSeguir ? 1 : 0.5 }]}
        >
          <IconoFlechaDerecha size={24} color="#FFFFFF" />
        </PressableScale>
      </View>
    </View>
  );
}

/** Lo que ocupa la barra sobre el contenido (para que no tape lo último) */
export const ALTO_BARRA_PEDIDO = 76;

const styles = StyleSheet.create({
  pie: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: MARGEN_LADOS_DETALLE,
    paddingTop: 10,
  },
  tarjeta: {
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
  valorTotal: { fontSize: 17 },
  // Separado de la flecha
  botonCorazon: {
    marginRight: 12,
    width: 42,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
  },
  botonSeguir: {
    backgroundColor: AZUL_SEGUIR,
    width: 46,
    height: 46,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: 23,
    overflow: "hidden",
  },
});
