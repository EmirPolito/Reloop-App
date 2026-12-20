import { Image } from "expo-image";
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { categoryFor } from "@/features/marketplace/logica/categorias";
import type { CategoryId } from "@/features/marketplace/logica/tipos";
import { portadaCategoria } from "../logica/precargaPortadas";

/** Separación entre tarjetas, de lado y hacia abajo */
const SEPARACION = 12;
/** Proporción de las imágenes (321 × 199) */
const PROPORCION = 321 / 199;

/** De dos en dos, en este orden */
const FILAS: CategoryId[][] = [
  ["mascota", "cambio"],
  ["donacion", "servicio"],
  ["comida", "venta"],
];

/** Categorías en tarjetas con imagen, de dos en dos; al presionar crecen apenas (1.03) */
export const CategoriasBusqueda = memo(function CategoriasBusqueda({
  onElegirCategoria,
}: {
  onElegirCategoria: (categoria: CategoryId) => void;
}) {
  return (
    <View style={styles.contenedor}>
      {FILAS.map((fila) => (
        <View key={fila.join()} style={styles.fila}>
          {fila.map((id) => (
            <PressableScale
              key={id}
              scaleTo={1.03}
              duration={180}
              onPress={() => onElegirCategoria(id)}
              accessibilityRole="button"
              accessibilityLabel={categoryFor(id).label}
              style={styles.tarjeta}
            >
              <Image
                source={portadaCategoria(id)}
                contentFit="cover"
                cachePolicy="memory"
                transition={0}
                style={styles.imagen}
              />
            </PressableScale>
          ))}
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  contenedor: { gap: SEPARACION },
  fila: { flexDirection: "row", gap: SEPARACION },
  tarjeta: { flex: 1 },
  imagen: { width: "100%", aspectRatio: PROPORCION, borderRadius: 18 },
});
