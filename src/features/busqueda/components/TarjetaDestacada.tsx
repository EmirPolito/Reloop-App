import { BlurView } from "expo-blur";
import { Image } from "expo-image";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  IconoCorazon,
  IconoCorazonRelleno,
} from "@/components/iconos/iconosPublicacion";
import { IconoEstrellaDetalle } from "@/features/marketplace/components/IconosDetalle";
import { categoryFor } from "@/features/marketplace/logica/categorias";
import {
  allowsProductRating,
  formatProductPrice,
} from "@/features/marketplace/logica/reglasPublicacion";
import type { Product } from "@/features/marketplace/logica/tipos";
import { INTER } from "@/features/perfil/editar/editarTema";
import { AppIcon } from "@/components/ui/IconoApp";
import { CON_DESENFOQUE } from "@/components/ui/PildoraCristal";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { PRODUCT_ICONS } from "@/constants/iconos";
import { Text } from "@/components/ui/Texto";
import { optimizedImageUrl } from "@/lib/urlImagen";

const AMARILLO = "#FFC93C";
const COLOR_FAVORITO = "#FF1744";

/** Cinco estrellas amarillas (las que no alcanza, en gris) y, al lado, cuántas reseñas */
export function EstrellasCompactas({
  valor,
  resenas,
  apagada,
  suave,
  tamano = 13,
}: {
  valor: number;
  resenas: number;
  apagada: string;
  suave: string;
  /** Tamaño de cada estrella; el número de reseñas va un punto más chico */
  tamano?: number;
}) {
  const llenas = Math.round(valor);
  return (
    <View
      accessibilityLabel={`${valor.toFixed(1)} de 5 estrellas, ${resenas} reseñas`}
      style={styles.estrellas}
    >
      {[1, 2, 3, 4, 5].map((n) => (
        <IconoEstrellaDetalle
          key={n}
          size={tamano}
          color={n <= llenas ? AMARILLO : apagada}
        />
      ))}
      <Text
        style={[
          INTER.regular,
          styles.resenas,
          { color: suave, fontSize: tamano - 1 },
        ]}
      >
        ({resenas})
      </Text>
    </View>
  );
}

/**
 * Publicación destacada en la búsqueda: la foto en un cuadro claro con el corazón abajo a la
 * derecha; debajo, el nombre, las estrellas con cuántas reseñas tiene y el precio.
 */
export const TarjetaDestacada = memo(function TarjetaDestacada({
  item,
  ancho,
  favorito,
  onOpen,
  onToggleFavorite,
}: {
  item: Product;
  ancho: number;
  favorito: boolean;
  onOpen: (productId: string) => void;
  onToggleFavorite: (productId: string) => void;
}) {
  const { isDark } = useAppTheme();
  const foto = optimizedImageUrl(item.imageUri, ancho * 2);
  const texto = isDark ? "#F1F5F9" : "#101010";
  const suave = isDark ? "#94A3B8" : "#6B6B70";
  const precio = formatProductPrice(item) ?? categoryFor(item.category).label;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`Abrir ${item.name}`}
      onPress={() => onOpen(item.id)}
      style={{ width: ancho }}
    >
      <View
        style={[
          styles.foto,
          { height: ancho, backgroundColor: isDark ? "#1E1E22" : "#F2F2F4" },
        ]}
      >
        {foto ? (
          <Image
            source={{ uri: foto }}
            contentFit="cover"
            cachePolicy="memory-disk"
            // La misma URL que en el inicio (mismo ancho): suele estar ya en memoria
            priority="high"
            transition={0}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <AppIcon
            name={PRODUCT_ICONS[item.category]}
            size={34}
            color={suave}
          />
        )}
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={
            favorito ? "Quitar de favoritos" : "Agregar a favoritos"
          }
          accessibilityState={{ selected: favorito }}
          onPress={() => onToggleFavorite(item.id)}
          hitSlop={8}
          style={styles.corazon}
        >
          {/* El mismo cristal que la píldora de quien vende en las destacadas */}
          {CON_DESENFOQUE ? (
            <BlurView
              intensity={28}
              tint="dark"
              style={StyleSheet.absoluteFill}
            />
          ) : null}
          {favorito ? (
            <IconoCorazonRelleno size={21} color={COLOR_FAVORITO} />
          ) : (
            <IconoCorazon size={21} color="#FFFFFF" />
          )}
        </Pressable>
      </View>

      <View style={styles.textos}>
        <Text
          numberOfLines={1}
          style={[INTER.semibold, styles.nombre, { color: texto }]}
        >
          {item.name}
        </Text>
        {allowsProductRating(item.category) ? (
          <EstrellasCompactas
            valor={item.rating ?? 0}
            resenas={item.reviewCount}
            apagada={isDark ? "#4A4A4A" : "#D4D4D4"}
            suave={suave}
          />
        ) : null}
        <Text
          numberOfLines={1}
          style={[INTER.medium, styles.precio, { color: texto }]}
        >
          {precio}
        </Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  foto: {
    width: "100%",
    borderRadius: 16,
    overflow: "hidden",
    alignItems: "center",
    justifyContent: "center",
  },
  corazon: {
    position: "absolute",
    right: 8,
    bottom: 8,
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: "hidden",
    backgroundColor: CON_DESENFOQUE
      ? "rgba(255,255,255,0.14)"
      : "rgba(30,30,32,0.45)",
    alignItems: "center",
    justifyContent: "center",
  },
  textos: { paddingTop: 8, paddingHorizontal: 2, gap: 2 },
  nombre: { fontSize: 14 },
  estrellas: { flexDirection: "row", alignItems: "center", gap: 1 },
  resenas: { fontSize: 12, marginLeft: 3 },
  precio: { fontSize: 13.5, marginTop: 1 },
});
