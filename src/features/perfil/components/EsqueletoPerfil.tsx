import { Skeleton } from "heroui-native";
import { StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ALTO_PORTADA } from "../1-portada";
import { BORDE_AVATAR, SOLAPE_AVATAR } from "../3-informacion";
import { EsqueletoPublicaciones } from "../4-publicaciones";
import { LADO_AVATAR, fondoPerfil } from "../logica/estilos";

/**
 * El perfil de otra persona mientras se lee: la misma forma que el perfil de verdad (la
 * portada, avatar, nombre, descripción, las tres píldoras y las publicaciones de dos en dos),
 * así al llegar los datos nada cambia de lugar.
 */
export function EsqueletoPerfil({ isDark }: { isDark: boolean }) {
  const insets = useSafeAreaInsets();
  const ladoMarco = LADO_AVATAR + BORDE_AVATAR * 2;
  const fondo = fondoPerfil(isDark);

  return (
    <View
      accessibilityLabel="Cargando perfil"
      accessibilityRole="progressbar"
      style={[styles.pantalla, { backgroundColor: fondo }]}
    >
      <View style={{ height: insets.top + ALTO_PORTADA }}>
        <Skeleton className="size-full" />
      </View>

      <View style={styles.info}>
        <View
          style={{
            width: ladoMarco,
            height: ladoMarco,
            borderRadius: ladoMarco / 2,
            padding: BORDE_AVATAR,
            backgroundColor: fondo,
          }}
        >
          <Skeleton className="size-full rounded-full" />
        </View>
        <Skeleton className="h-5 w-1/2 rounded-md" />
        <Skeleton className="h-3.5 w-3/4 rounded-md" />
        <View style={styles.stats}>
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-7 w-24 rounded-full" />
          ))}
        </View>
      </View>

      <View style={styles.publicaciones}>
        <EsqueletoPublicaciones />
      </View>
    </View>
  );
}

// Las mismas medidas que `1-portada.tsx`, `3-informacion.tsx` y `VistaPerfil.tsx`
const styles = StyleSheet.create({
  pantalla: { flex: 1 },
  info: {
    marginTop: -SOLAPE_AVATAR - BORDE_AVATAR,
    alignItems: "center",
    gap: 8,
  },
  stats: { flexDirection: "row", gap: 8, marginTop: 6 },
  publicaciones: { marginTop: 40, paddingHorizontal: 16 },
});
