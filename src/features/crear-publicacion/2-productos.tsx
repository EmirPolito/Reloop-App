import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { estiloTarjetaCristal } from "@/components/ui/cristalSuave";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { Text, TextInput } from "@/components/ui/Texto";
import { MAX_OPCIONES, type DraftOption } from "./logica/reglasBorrador";

/**
 * Venta y comida: los productos que se pueden pedir (p. ej., cada sabor de refresco). Cada
 * producto lleva su imagen a la izquierda (tocarla elige la foto), el nombre con una X para
 * quitarlo y, abajo, el precio y cuántos tiene.
 */
export function ProductosPublicacion({
  opciones,
  ocupado,
  onCambiar,
  onElegirFoto,
  onQuitar,
  onAgregar,
}: {
  opciones: readonly DraftOption[];
  ocupado: boolean;
  onCambiar: (key: string, cambio: Partial<DraftOption>) => void;
  onElegirFoto: (key: string) => void;
  onQuitar: (key: string) => void;
  onAgregar: () => void;
}) {
  const { isDark } = useAppTheme();
  const texto = isDark ? "#F1F5F9" : "#101010";
  const suave = isDark ? "#A9A5B7" : "#828690";
  const fondo = isDark ? "rgba(255,255,255,0.06)" : "#F1F1F3";

  return (
    <View style={styles.lista}>
      {opciones.map((opcion, i) => (
        <View
          key={opcion.key}
          // Blanca como la tarjeta del producto en el pedido
          style={[estiloTarjetaCristal(isDark), styles.tarjeta]}
        >
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={
              opcion.photo
                ? `Cambiar la foto del producto ${i + 1}`
                : `Elegir la foto del producto ${i + 1}`
            }
            disabled={ocupado}
            onPress={() => onElegirFoto(opcion.key)}
            scaleTo={0.94}
            style={[styles.foto, { backgroundColor: fondo }]}
          >
            {opcion.photo ? (
              <Image
                source={{ uri: opcion.photo }}
                contentFit="cover"
                style={StyleSheet.absoluteFill}
              />
            ) : (
              <Ionicons name="camera-outline" size={22} color={suave} />
            )}
          </PressableScale>
          <View style={styles.campos}>
            <View style={styles.filaNombre}>
              <TextInput
                accessibilityLabel={`Nombre del producto ${i + 1}`}
                value={opcion.name}
                onChangeText={(name) => onCambiar(opcion.key, { name })}
                placeholder="Nombre (ej. Refresco de cola)"
                placeholderTextColor={suave}
                maxLength={40}
                style={[styles.nombre, { color: texto }]}
              />
              <PressableScale
                accessibilityRole="button"
                accessibilityLabel={`Quitar el producto ${i + 1}`}
                onPress={() => onQuitar(opcion.key)}
                scaleTo={0.88}
                hitSlop={8}
              >
                <Ionicons name="close-circle-outline" size={19} color={suave} />
              </PressableScale>
            </View>
            <View style={styles.filaPrecio}>
              <TextInput
                accessibilityLabel={`Precio del producto ${i + 1}`}
                value={opcion.priceText}
                onChangeText={(priceText) =>
                  onCambiar(opcion.key, { priceText })
                }
                placeholder="Precio ($0.00)"
                placeholderTextColor={suave}
                keyboardType="decimal-pad"
                style={[
                  styles.precio,
                  { color: texto, backgroundColor: fondo },
                ]}
              />
              <View style={[styles.cantidad, { backgroundColor: fondo }]}>
                <TextInput
                  accessibilityLabel={`Cuántos tienes del producto ${i + 1}`}
                  value={opcion.quantityText}
                  onChangeText={(quantityText) =>
                    onCambiar(opcion.key, {
                      quantityText: quantityText.replace(/[^0-9]/g, ""),
                    })
                  }
                  placeholder="1"
                  placeholderTextColor={suave}
                  keyboardType="number-pad"
                  maxLength={4}
                  style={[styles.cantidadTexto, { color: texto }]}
                />
                <Text style={[styles.cantidadEtiqueta, { color: suave }]}>
                  pzas.
                </Text>
              </View>
            </View>
          </View>
        </View>
      ))}

      {opciones.length < MAX_OPCIONES ? (
        <PressableScale
          accessibilityRole="button"
          onPress={onAgregar}
          scaleTo={0.97}
          style={[styles.agregar, { backgroundColor: fondo }]}
        >
          <Ionicons name="add" size={18} color={texto} />
          <Text style={[styles.agregarTexto, { color: texto }]}>
            Agregar otro producto
          </Text>
        </PressableScale>
      ) : null}
    </View>
  );
}

/** Mismas medidas que la tarjeta del producto en el pedido (`ListaProductos`) */
const RADIO_TARJETA = 18;
const LADO_FOTO = 72;

const styles = StyleSheet.create({
  lista: { gap: 12 },
  tarjeta: {
    flexDirection: "row",
    gap: 12,
    borderRadius: RADIO_TARJETA,
  },
  // Cuadrada, pegada a la orilla izquierda y con las cuatro esquinas redondas
  foto: {
    width: LADO_FOTO,
    // Llena todo el alto de la tarjeta (sin franjas arriba ni abajo)
    minHeight: LADO_FOTO,
    alignSelf: "stretch",
    // Menos 1 por el borde de la tarjeta
    borderRadius: RADIO_TARJETA - 1,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  // minWidth 0: sin él, los campos empujaban la tarjeta y "pzas." se salía por la derecha
  campos: {
    flex: 1,
    minWidth: 0,
    gap: 6,
    justifyContent: "center",
    // Nombre + precio + este relleno suman el alto de la foto: queda cuadrada
    paddingVertical: 6,
    paddingRight: 10,
  },
  filaNombre: { flexDirection: "row", alignItems: "center", gap: 8 },
  nombre: {
    flex: 1,
    minWidth: 0,
    height: 22,
    fontSize: 14,
    paddingVertical: 0,
  },
  filaPrecio: { flexDirection: "row", gap: 6 },
  precio: {
    flex: 1,
    minWidth: 0,
    height: 32,
    borderRadius: 9,
    paddingHorizontal: 10,
    fontSize: 13.5,
  },
  // Cuántas piezas tiene: el número y, a su lado, "pzas."
  cantidad: {
    width: 72,
    height: 32,
    borderRadius: 9,
    paddingHorizontal: 10,
    flexDirection: "row",
    alignItems: "center",
    gap: 4,
  },
  cantidadTexto: { flex: 1, minWidth: 0, fontSize: 13.5, paddingVertical: 0 },
  cantidadEtiqueta: { fontSize: 13 },
  agregar: {
    height: 46,
    borderRadius: 23,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
  },
  agregarTexto: { fontSize: 15, fontWeight: "500" },
});
