import { Skeleton } from "heroui-native";
import { StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";

import { IllustratedEmptyState } from "@/components/ui/EstadoVacioIlustrado";
import type { FeedStatus } from "@/features/marketplace/hooks/useDatosPublicaciones";
import type { Product } from "@/features/marketplace/logica/tipos";
import { ListaPublicaciones } from "./components/ListaPublicaciones";
import { IconoPublicaciones } from "@/components/iconos/iconosApp";

/** Textos del estado vacío según si el perfil es propio o ajeno */
const VACIO: Record<"propio" | "ajeno", { title: string; message: string }> = {
  propio: {
    title: "Aún no tienes publicaciones",
    message: "Lo que publiques aparecerá aquí automáticamente.",
  },
  ajeno: {
    title: "Aún no hay publicaciones",
    message: "Las publicaciones de esta persona aparecerán aquí.",
  },
};

/** Las publicaciones del perfil, o su estado vacío (sin pestañas: solo publicaciones) */
export function PublicacionesPerfil({
  publicaciones,
  status,
  isOwn,
  isDark,
  onOpen,
  style,
}: {
  publicaciones: Product[];
  status: FeedStatus;
  isOwn: boolean;
  isDark: boolean;
  onOpen: (productId: string) => void;
  /** Avisa de dónde empieza la sección (px dentro del scroll) cada vez que se mide */
  style?: StyleProp<ViewStyle>;
}) {
  const colorIconoVacio = isDark ? "#475569" : "#e4e4e4ff";

  const vacio = VACIO[isOwn ? "propio" : "ajeno"];
  let contenido;
  if (publicaciones.length) {
    // Las publicaciones una por una (en el perfil propio, con republicar, editar y eliminar)
    contenido = (
      <ListaPublicaciones items={publicaciones} isOwn={isOwn} onOpen={onOpen} />
    );
  } else if (status === "loading") {
    contenido = <EsqueletoPublicaciones />;
  } else {
    contenido = (
      <IllustratedEmptyState
        icon={<IconoPublicaciones size={80} color={colorIconoVacio} />}
        title={vacio.title}
        message={vacio.message}
        style={{ paddingTop: 60, paddingBottom: 80 }}
      />
    );
  }

  return <View style={style}>{contenido}</View>;
}

/** Mientras cargan: tarjetas de carga (el `Skeleton` de HeroUI) de dos en dos */
export function EsqueletoPublicaciones() {
  return (
    <View
      accessibilityLabel="Cargando publicaciones"
      accessibilityRole="progressbar"
      style={styles.esqueleto}
    >
      {[0, 1].map((fila) => (
        <View key={fila} style={styles.esqueletoFila}>
          {[0, 1].map((i) => (
            <View key={i} style={styles.esqueletoTarjeta}>
              <Skeleton
                className="w-full rounded-3xl"
                style={styles.esqueletoFoto}
              />
              <Skeleton className="h-2.5 w-3/4 rounded-md" />
              <Skeleton className="h-2.5 w-2/5 rounded-md" />
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  esqueleto: { marginTop: 14, gap: 18 },
  esqueletoFila: { flexDirection: "row", gap: 14 },
  esqueletoTarjeta: { flex: 1, gap: 8 },
  esqueletoFoto: { aspectRatio: 1 },
});
