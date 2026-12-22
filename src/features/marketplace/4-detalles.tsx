import type { ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { coloresPedido } from "@/features/pedidos/logica/colores";
import { INTER } from "@/features/perfil/editar/editarTema";
import {
  IconoCategoriaDetalle,
  IconoUbicacionDetalle,
} from "./components/IconosDetalle";
import { categoryFor } from "./logica/categorias";
import { RADIO_TARJETA_DETALLE } from "./estilosDetalle";
import type { Product } from "./logica/tipos";

/** Dos tarjetas blancas lado a lado: la categoría y, si la tiene, la ubicación */
export function DetallesPublicacion({ product }: { product: Product }) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  return (
    <View style={styles.fila}>
      <Detalle
        icono={<IconoCategoriaDetalle size={20} color={c.texto} />}
        etiqueta="Categoría"
        valor={categoryFor(product.category).label}
      />
      {product.ubicacion ? (
        <Detalle
          icono={<IconoUbicacionDetalle size={20} color="#FF4D67" />}
          etiqueta="Ubicación"
          valor={product.ubicacion}
        />
      ) : null}
    </View>
  );
}

/** Una tarjeta: el icono con su etiqueta en gris y, debajo, el valor */
function Detalle({
  icono,
  etiqueta,
  valor,
}: {
  icono: ReactNode;
  etiqueta: string;
  valor: string;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  return (
    <View
      style={[
        styles.tarjeta,
        { backgroundColor: c.tarjeta, borderColor: c.borde },
        !isDark && styles.contorno,
      ]}
    >
      <View style={styles.etiqueta}>
        {icono}
        <Text style={[INTER.regular, styles.etiquetaTexto, { color: c.suave }]}>
          {etiqueta}
        </Text>
      </View>
      <Text
        numberOfLines={1}
        style={[INTER.medium, styles.valor, { color: c.texto }]}
      >
        {valor}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  contorno: { borderWidth: 1 },
  fila: { flexDirection: "row", gap: 14 },
  tarjeta: {
    flex: 1,
    minWidth: 0,
    gap: 10,
    padding: 16,
    borderRadius: RADIO_TARJETA_DETALLE,
  },
  etiqueta: { flexDirection: "row", alignItems: "center", gap: 6 },
  etiquetaTexto: { fontSize: 14 },
  valor: { fontSize: 15 },
});
