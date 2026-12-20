import { Image } from "expo-image";
import { LinearGradient } from "expo-linear-gradient";
import { memo } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import {
  IconoCorazon,
  IconoCorazonRelleno,
} from "@/components/iconos/iconosPublicacion";
import { useAppTheme } from "@/components/tema/ProveedorTema";
import { AppIcon } from "@/components/ui/IconoApp";
import { Text } from "@/components/ui/Texto";
import { PRODUCT_COLORS, PRODUCT_ICONS } from "@/constants/iconos";
import { AvatarVendedor } from "@/features/marketplace/components/AvatarVendedor";
import { formatProductPrice } from "@/features/marketplace/logica/reglasPublicacion";
import type { Product } from "@/features/marketplace/logica/tipos";
import { usePerfilDe } from "@/features/perfil/hooks/usePerfilDe";
import { optimizedImageUrl } from "@/lib/urlImagen";
import { coloresInicio } from "../estilos";

const COLOR_FAVORITO = "#FF2D55";
const RADIO = 20;
/** Aire entre la foto y la orilla de la tarjeta */
const MARGEN_FOTO = 5;

/**
 * Publicación de cuenta gratis en el inicio: un cuadro con la foto cuadrada arriba y, abajo,
 * el nombre, el precio y quien vende. Las de Premium van en las destacadas (`FilaDestacadas`).
 */
export const TarjetaGratis = memo(function TarjetaGratis({
  item,
  cardWidth,
  favorite,
  onOpen,
  onOpenSeller,
  onToggleFavorite,
}: {
  item: Product;
  cardWidth: number;
  favorite: boolean;
  onOpen: (productId: string) => void;
  onOpenSeller: (ownerId: string) => void;
  onToggleFavorite: (productId: string) => void;
}) {
  const { isDark } = useAppTheme();
  const c = coloresInicio(isDark);
  const perfil = usePerfilDe(item.ownerId);
  const nombreUsuario = perfil?.name ?? item.seller;
  const ladoFoto = cardWidth - MARGEN_FOTO * 2;
  const imageUri = optimizedImageUrl(item.imageUri, ladoFoto * 2);
  const precio = formatProductPrice(item);

  return (
    <View
      style={[
        estilos.tarjeta,
        { width: cardWidth, backgroundColor: c.tarjeta },
      ]}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Abrir ${item.name}`}
        onPress={() => onOpen(item.id)}
      >
        <View style={[estilos.foto, { width: ladoFoto, height: ladoFoto }]}>
          <LinearGradient
            colors={PRODUCT_COLORS[item.category]}
            style={[StyleSheet.absoluteFill, estilos.centro]}
          >
            {imageUri ? null : (
              <AppIcon
                name={PRODUCT_ICONS[item.category]}
                size={36}
                color="#FFFFFF"
              />
            )}
          </LinearGradient>
          {imageUri ? (
            <Image
              source={{ uri: imageUri }}
              contentFit="cover"
              cachePolicy="memory-disk"
              transition={0}
              style={StyleSheet.absoluteFill}
            />
          ) : null}
        </View>
        <View style={estilos.info}>
          <Text numberOfLines={1} style={[estilos.nombre, { color: c.texto }]}>
            {item.name}
          </Text>
          {precio ? (
            <Text
              numberOfLines={1}
              style={[estilos.precio, { color: c.texto }]}
            >
              {precio}
            </Text>
          ) : null}
        </View>
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Ver perfil de ${nombreUsuario}`}
        onPress={() => onOpenSeller(item.ownerId)}
        hitSlop={4}
        style={estilos.vendedor}
      >
        <AvatarVendedor
          ownerId={item.ownerId}
          fallbackName={nombreUsuario}
          size={20}
        />
        <Text numberOfLines={1} style={[estilos.usuario, { color: c.suave }]}>
          {nombreUsuario}
        </Text>
      </Pressable>

      {/* Fuera del botón de abrir (un botón no puede ir dentro de otro), sobre la foto */}
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={
          favorite ? "Quitar de favoritos" : "Agregar a favoritos"
        }
        accessibilityState={{ selected: favorite }}
        onPress={() => onToggleFavorite(item.id)}
        hitSlop={8}
        style={estilos.corazon}
      >
        {favorite ? (
          <IconoCorazonRelleno size={17} color={COLOR_FAVORITO} />
        ) : (
          <IconoCorazon size={17} color="#FFFFFF" />
        )}
      </Pressable>
    </View>
  );
});

const estilos = StyleSheet.create({
  tarjeta: {
    borderRadius: RADIO,
    padding: MARGEN_FOTO,
    paddingBottom: 10,
  },
  foto: {
    borderRadius: RADIO - MARGEN_FOTO,
    overflow: "hidden",
  },
  centro: { alignItems: "center", justifyContent: "center" },
  info: { paddingHorizontal: 6, paddingTop: 8, gap: 2 },
  nombre: { fontFamily: "Inter_600SemiBold", fontSize: 14.5 },
  precio: { fontFamily: "Inter_700Bold", fontSize: 14 },
  vendedor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 6,
    paddingTop: 6,
  },
  usuario: { flexShrink: 1, fontFamily: "Inter_500Medium", fontSize: 12 },
  corazon: {
    position: "absolute",
    top: MARGEN_FOTO + 6,
    right: MARGEN_FOTO + 6,
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
    backgroundColor: "rgba(0,0,0,0.28)",
  },
});
