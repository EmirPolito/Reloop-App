import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { useRef, useState, type ComponentRef } from "react";
import {
  ScrollView,
  StyleSheet,
  View,
  type LayoutChangeEvent,
  type StyleProp,
  type ViewStyle,
} from "react-native";

import { PressableScale } from "@/components/PresionableEscala";
import { AppIcon } from "@/components/ui/IconoApp";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { PRODUCT_COLORS, PRODUCT_ICONS } from "@/constants/iconos";
import { optimizedImageUrl } from "@/lib/urlImagen";
import type { CategoryId } from "../logica/tipos";

const ANCHO_GRANDE = 1000;

/**
 * Galería deslizable de la publicación con indicadores para elegir una imagen.
 */
export function GaleriaPublicacion({
  imagenes,
  categoria,
  favorito,
  onFavorito,
  estilo,
}: {
  imagenes: readonly string[];
  categoria: CategoryId;
  favorito: boolean;
  /** Sin esto no se muestra el corazón */
  onFavorito?: () => void;
  /** Estilo aplicado al marco de la foto */
  estilo?: StyleProp<ViewStyle>;
}) {
  const { isDark } = useAppTheme();
  const [elegida, setElegida] = useState(0);
  const [ancho, setAncho] = useState(0);
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const unaImagen =
    imagenes.length === 1 ? optimizedImageUrl(imagenes[0], ANCHO_GRANDE) : null;

  function medirMarco(event: LayoutChangeEvent) {
    setAncho(event.nativeEvent.layout.width);
  }

  function elegirImagen(indice: number) {
    setElegida(indice);
    scrollRef.current?.scrollTo({ x: ancho * indice, y: 0, animated: true });
  }

  return (
    <View>
      <View onLayout={medirMarco} style={[styles.marco, estilo]}>
        <LinearGradient
          colors={PRODUCT_COLORS[categoria]}
          style={StyleSheet.absoluteFill}
        />
        {imagenes.length > 1 ? (
          <ScrollView
            ref={scrollRef}
            horizontal
            pagingEnabled
            nestedScrollEnabled
            directionalLockEnabled
            showsHorizontalScrollIndicator={false}
            style={StyleSheet.absoluteFill}
            onMomentumScrollEnd={(event) => {
              const anchoPagina = event.nativeEvent.layoutMeasurement.width;
              if (anchoPagina > 0) {
                setElegida(
                  Math.round(event.nativeEvent.contentOffset.x / anchoPagina),
                );
              }
            }}
          >
            {imagenes.map((imagen, indice) => {
              const grande = optimizedImageUrl(imagen, ANCHO_GRANDE);
              return (
                <View
                  key={`${imagen}-${indice}`}
                  style={[styles.pagina, { width: ancho || "100%" }]}
                >
                  {grande ? (
                    <Image
                      source={{ uri: grande }}
                      contentFit="cover"
                      cachePolicy="memory-disk"
                      transition={220}
                      style={StyleSheet.absoluteFill}
                    />
                  ) : (
                    <View style={styles.sinFoto}>
                      <AppIcon
                        name={PRODUCT_ICONS[categoria]}
                        size={58}
                        color="#FFFFFF"
                      />
                    </View>
                  )}
                </View>
              );
            })}
          </ScrollView>
        ) : unaImagen ? (
          <Image
            source={{ uri: unaImagen }}
            contentFit="cover"
            cachePolicy="memory-disk"
            transition={220}
            style={StyleSheet.absoluteFill}
          />
        ) : (
          <View style={styles.sinFoto}>
            <AppIcon
              name={PRODUCT_ICONS[categoria]}
              size={58}
              color="#FFFFFF"
            />
          </View>
        )}
        {onFavorito ? (
          <PressableScale
            accessibilityRole="button"
            accessibilityLabel={
              favorito ? "Quitar de favoritos" : "Agregar a favoritos"
            }
            accessibilityState={{ selected: favorito }}
            onPress={onFavorito}
            scaleTo={0.9}
            style={styles.corazon}
          >
            <Ionicons
              name={favorito ? "heart" : "heart-outline"}
              size={21}
              color={favorito ? "#FF386B" : "#171717"}
            />
          </PressableScale>
        ) : null}
      </View>
      {imagenes.length > 1 ? (
        <View style={styles.puntos}>
          {imagenes.map((_, i) => (
            <PressableScale
              key={i}
              accessibilityRole="button"
              accessibilityLabel={`Ver foto ${i + 1} de ${imagenes.length}`}
              accessibilityState={{ selected: i === elegida }}
              onPress={() => elegirImagen(i)}
              hitSlop={8}
              scaleTo={0.9}
              style={[
                styles.punto,
                {
                  width: i === elegida ? 20 : 7,
                  backgroundColor:
                    i === elegida
                      ? isDark
                        ? "#FFFFFF"
                        : "#171717"
                      : isDark
                        ? "rgba(255,255,255,0.28)"
                        : "rgba(23,23,23,0.2)",
                },
              ]}
            />
          ))}
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  marco: {
    width: "100%",
    aspectRatio: 1,
    borderRadius: 28,
    overflow: "hidden",
  },
  pagina: { height: "100%" },
  sinFoto: {
    ...StyleSheet.absoluteFill,
    alignItems: "center",
    justifyContent: "center",
  },
  corazon: {
    position: "absolute",
    right: 14,
    bottom: 14,
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "rgba(255,255,255,0.94)",
    alignItems: "center",
    justifyContent: "center",
  },
  puntos: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 6,
    paddingTop: 10,
    paddingBottom: 2,
  },
  punto: { height: 7, borderRadius: 4 },
});
