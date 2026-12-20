import { StyleSheet, View } from "react-native";

import { GaleriaPublicacion } from "./components/GaleriaPublicacion";
import type { Product } from "./logica/tipos";

/** La foto cuadrada (o las fotos, deslizables). Sin `onFavorito` no lleva corazón encima. */
export function GaleriaDetalle({
  product,
  favorito,
  onFavorito,
}: {
  product: Product;
  favorito: boolean;
  onFavorito?: () => void;
}) {
  return (
    <View style={styles.portada}>
      <GaleriaPublicacion
        imagenes={product.images}
        categoria={product.category}
        favorito={favorito}
        onFavorito={onFavorito}
        estilo={styles.foto}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  // Separada un poco más de la barra de arriba
  portada: { borderRadius: 24, overflow: "hidden", marginTop: 8 },
  foto: { aspectRatio: 1, borderRadius: 24 },
});
