import { StyleSheet, View } from "react-native";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text } from "@/components/ui/Texto";
import { ListaProductos } from "@/features/pedidos/components/ListaProductos";
import { coloresPedido } from "@/features/pedidos/logica/colores";
import { INTER } from "@/features/perfil/editar/editarTema";
import type { Product, ProductOption } from "./logica/tipos";

/** Sin productos guardados, la publicación misma es lo único que se pide */
export function opcionesDe(producto: Product): ProductOption[] {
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

/**
 * "Opciones" y, debajo, las tarjetas para elegir cuántos de cada uno (solo venta y comida, y
 * no en lo propio). Son dos piezas sueltas: el hueco entre ellas lo pone la pantalla.
 */
export function OpcionesDetalle({
  product,
  cantidades,
  onCambiar,
}: {
  product: Product;
  cantidades: Readonly<Record<string, number>>;
  onCambiar: (id: string, cantidad: number) => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresPedido(isDark);
  return (
    <>
      <View style={styles.encabezado}>
        <Text style={[INTER.medium, styles.titulo, { color: c.texto }]}>
          Opciones
        </Text>
        {product.availableQuantity === 0 ? (
          <Text style={[INTER.regular, styles.ayuda, { color: c.suave }]}>
            Sin productos disponibles.
          </Text>
        ) : null}
      </View>
      <ListaProductos
        opciones={opcionesDe(product)}
        cantidades={cantidades}
        // Sin productos aparte, lo que se puede pedir es lo que hay disponible
        maximo={product.availableQuantity}
        onCambiar={onCambiar}
      />
    </>
  );
}

const styles = StyleSheet.create({
  // Menos aire bajo el título: las opciones quedan pegadas a él
  encabezado: { gap: 4, marginTop: 14, marginBottom: -4 },
  // Del mismo tamaño que lo de debajo de Categoría y Ubicación
  titulo: { fontSize: 15 },
  ayuda: { fontSize: 14 },
});
