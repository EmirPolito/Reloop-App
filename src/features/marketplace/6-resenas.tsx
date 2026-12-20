import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { coloresPedido } from "@/features/pedidos/logica/colores";
import { INTER } from "@/features/perfil/editar/editarTema";
import { TarjetaResenas } from "@/features/resenas/components/TarjetaResenas";
import type { Resena } from "@/features/resenas/logica/formatoResena";
import type { Product } from "./logica/tipos";

/** El promedio con su reparto por estrellas y cada reseña (solo venta y comida) */
export function ResenasDetalle({
  product,
  resenas,
}: {
  product: Product;
  resenas: readonly Resena[];
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  const total = product.reviewCount ?? resenas.length;
  return (
    <View style={styles.seccion}>
      <Text
        accessibilityRole="header"
        style={[INTER.semibold, styles.titulo, { color: c.texto }]}
      >
        {total > 0 ? ` (${total})` : ""}
      </Text>
      <TarjetaResenas
        resenas={resenas}
        promedio={product.rating}
        total={product.reviewCount}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  seccion: { gap: 14, marginTop: 10 },
  titulo: { fontSize: 15 },
});
