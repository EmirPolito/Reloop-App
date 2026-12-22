import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { coloresPedido } from "@/features/pedidos/logica/colores";
import { INTER } from "@/features/perfil/editar/editarTema";
import { IconoEstrellaDetalle } from "./components/IconosDetalle";
import { RADIO_TARJETA_DETALLE } from "./estilosDetalle";
import type { Product } from "./logica/tipos";

/**
 * Tarjeta blanca con el título (y, en venta y comida, la calificación a su derecha) y la
 * descripción debajo.
 */
export function TituloDetalle({
  product,
  conCalificacion,
}: {
  product: Product;
  conCalificacion: boolean;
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
      <View style={styles.tituloDescripcion}>
        <View style={styles.filaTitulo}>
          <Text style={[INTER.semibold, styles.titulo, { color: c.texto }]}>
            {product.name}
          </Text>
          {conCalificacion ? (
            <View style={styles.calificacion}>
              <IconoEstrellaDetalle size={16} color="#FFC93C" />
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
          <Text style={[INTER.regular, styles.descripcion, { color: c.suave }]}>
            {product.description}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  contorno: { borderWidth: 1 },
  tarjeta: { borderRadius: RADIO_TARJETA_DETALLE, padding: 16, marginTop: 10 },
  tituloDescripcion: { gap: 4 },
  // Escala de todo el detalle: títulos 16, descripciones y etiquetas 14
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
  descripcion: { fontSize: 14, lineHeight: 20 },
});
