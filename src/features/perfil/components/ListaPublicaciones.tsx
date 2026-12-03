import { memo, useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { PRODUCT_GRID_GAP } from "@/constants/layout";

import { TarjetaPublicacion } from "@/features/home/components/TarjetaPublicacion";
import { AccionesPublicacion } from "@/features/marketplace/components/AccionesPublicacion";
import { ConfirmarEliminar } from "@/features/marketplace/components/ConfirmarEliminar";
import { SheetEditarPublicacion } from "@/features/marketplace/components/SheetEditarPublicacion";
import { useToggleFavorite } from "@/features/marketplace/hooks/useToggleFavorite";
import { useMarketplaceState } from "@/features/marketplace/MarketplaceProvider";
import { deleteProduct } from "@/features/marketplace/productRepository";
import type { Product } from "@/features/marketplace/types";
import { useAvisos } from "@/features/avisos/AvisosProvider";
import { useNavegacion } from "@/features/navigation/useNavegacion";
import { useProductCardWidth } from "@/hooks/useProductCardWidth";
import { describeFirestoreError } from "@/lib/firestoreValues";

/** Separación entre filas: la misma de home */
const SEPARACION_FILAS = 14;

/**
 * Publicaciones del perfil una por una, de dos en dos y del mismo tamaño que en home, sin
 * encabezado (ya se sabe de quién es). En el perfil propio, dentro de la foto y abajo, los
 * botones de republicar, editar (abre un drawer) y eliminar (pide confirmar); cada acción avisa
 * arriba al terminar.
 */
export const ListaPublicaciones = memo(function ListaPublicaciones({
  items,
  isOwn,
  onOpen,
}: {
  items: Product[];
  isOwn: boolean;
  onOpen: (productId: string) => void;
}) {
  const { favorites } = useMarketplaceState();
  const toggleFavorite = useToggleFavorite();
  const { openUserProfile } = useNavegacion();
  const { mostrar } = useAvisos();
  const cardWidth = useProductCardWidth(2);
  // Buscar en un Set es directo (en el arreglo había que recorrerlo por cada tarjeta)
  const favoritos = useMemo(() => new Set(favorites), [favorites]);
  const [editando, setEditando] = useState<Product | null>(null);
  const [porEliminar, setPorEliminar] = useState<Product | null>(null);
  const [eliminando, setEliminando] = useState(false);

  const eliminar = async () => {
    if (!porEliminar || eliminando) return;
    const producto = porEliminar;
    setEliminando(true);
    try {
      await deleteProduct(producto.id);
      setPorEliminar(null);
      mostrar({
        tipo: "eliminada",
        titulo: "Publicación eliminada",
        descripcion: `"${producto.name}" se eliminó correctamente.`,
      });
    } catch (error) {
      setPorEliminar(null);
      mostrar({
        tipo: "error",
        titulo: "No se pudo eliminar",
        descripcion: describeFirestoreError(error),
      });
    } finally {
      setEliminando(false);
    }
  };

  return (
    <View>
      {cardWidth > 0 ? (
        <View style={styles.cuadricula}>
          {items.map((item) => (
            <TarjetaPublicacion
              key={item.id}
              item={item}
              cardWidth={cardWidth}
              sinEncabezado
              favorite={favoritos.has(item.id)}
              onOpen={onOpen}
              onOpenSeller={openUserProfile}
              onToggleFavorite={toggleFavorite}
              acciones={
                isOwn ? (
                  <AccionesPublicacion
                    item={item}
                    onEditar={setEditando}
                    onEliminar={setPorEliminar}
                  />
                ) : undefined
              }
            />
          ))}
        </View>
      ) : null}

      {isOwn ? (
        <>
          <SheetEditarPublicacion
            producto={editando}
            onClose={() => setEditando(null)}
          />
          <ConfirmarEliminar
            producto={porEliminar}
            eliminando={eliminando}
            onCancelar={() => setPorEliminar(null)}
            onConfirmar={() => void eliminar()}
          />
        </>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  // Dos por fila, como en home
  cuadricula: {
    flexDirection: "row",
    flexWrap: "wrap",
    columnGap: PRODUCT_GRID_GAP,
    rowGap: SEPARACION_FILAS,
  },
});
