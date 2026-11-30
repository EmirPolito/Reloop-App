import { Skeleton } from "heroui-native";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { INTER } from "@/features/perfil/editar/editarTema";
import { AppIcon } from "@/features/shared/AppIcon";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { Text } from "@/features/shared/Text";

export function EsqueletoDetalle({ onBack }: { onBack: () => void }) {
  const { isDark } = useAppTheme();
  const insets = useSafeAreaInsets();
  const fondo = isDark ? "#111111" : "#FAFAFA";

  return (
    <View
      accessibilityLabel="Cargando publicación"
      accessibilityRole="progressbar"
      style={[styles.root, { backgroundColor: fondo }]}
    >
      <View style={[styles.header, { paddingTop: insets.top + 6 }]}>
        <View style={styles.accionesCabecera}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            onPress={onBack}
            style={[
              styles.botonCabecera,
              { backgroundColor: isDark ? "#1C1C1C" : "#FFFFFF" },
            ]}
          >
            <AppIcon
              name="back"
              size={21}
              color={isDark ? "#FFFFFF" : "#23242C"}
            />
          </Pressable>
          <Skeleton className="h-5 w-2 rounded-md" />
        </View>
        <View
          pointerEvents="none"
          style={[
            styles.tituloBarra,
            { top: insets.top + 6, height: 42 },
          ]}
        >
          <Text
            style={[
              INTER.semibold,
              styles.titulo,
              { color: isDark ? "#F5F5F5" : "#171717" },
            ]}
          >
            Pedir
          </Text>
        </View>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.contenido,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.vendedor}>
          <Skeleton className="size-10 rounded-full" />
          <View style={styles.vendedorTexto}>
            <Skeleton className="h-3 w-2/5 rounded-md" />
            <Skeleton className="h-2.5 w-1/4 rounded-md" />
          </View>
          <Skeleton className="h-5 w-2 rounded-md" />
        </View>
        <View style={styles.marcoFoto}>
          <Skeleton className="w-full" style={styles.foto} />
          <Skeleton className="size-10 rounded-full" style={styles.corazon} />
        </View>
        <View style={styles.info}>
          <View style={styles.producto}>
            <Skeleton className="h-6 flex-1 rounded-md" />
            <Skeleton className="h-5 w-28 rounded-md" />
          </View>
          <View style={styles.detalles}>
            <Skeleton className="h-4 flex-1 rounded-md" />
            <Skeleton className="h-4 flex-1 rounded-md" />
            <Skeleton className="h-4 flex-1 rounded-md" />
          </View>
          <View style={styles.descripcion}>
            <Skeleton className="h-5 w-1/4 rounded-md" />
            <Skeleton className="h-3 w-full rounded-md" />
            <Skeleton className="h-3 w-5/6 rounded-md" />
          </View>
          <View style={styles.opcion}>
            <Skeleton className="size-20 rounded-[18px]" />
            <View style={styles.vendedorTexto}>
              <Skeleton className="h-3 w-2/5 rounded-md" />
              <Skeleton className="h-3 w-1/4 rounded-md" />
            </View>
          </View>
          <View style={styles.resenas}>
            <Skeleton className="h-5 w-1/4 rounded-md" />
            <Skeleton className="h-4 w-3 rounded-md" />
          </View>
        </View>
      </ScrollView>

      <View
        style={[
          styles.pie,
          {
            paddingBottom: Math.max(insets.bottom, 12),
            backgroundColor: fondo,
          },
        ]}
      >
        <View
          style={[
            styles.pieTarjeta,
            { backgroundColor: isDark ? "#1C1C1C" : "#FFFFFF" },
          ]}
        >
          <View style={styles.total}>
            <Skeleton className="h-3 w-12 rounded-md" />
            <Skeleton className="h-6 w-20 rounded-md" />
          </View>
          <Skeleton className="h-[50px] w-36 rounded-full" />
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    paddingHorizontal: 18,
    paddingBottom: 8,
  },
  accionesCabecera: { flexDirection: "row", alignItems: "center", gap: 4 },
  botonCabecera: {
    width: 42,
    height: 42,
    borderRadius: 21,
    alignItems: "center",
    justifyContent: "center",
  },
  tituloBarra: {
    position: "absolute",
    left: 0,
    right: 0,
    alignItems: "center",
    justifyContent: "center",
  },
  titulo: { textAlign: "center", fontSize: 18 },
  contenido: { paddingHorizontal: 18, paddingTop: 8, gap: 16 },
  foto: { aspectRatio: 0.96, borderRadius: 24 },
  info: { gap: 10 },
  vendedor: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    minHeight: 42,
  },
  vendedorTexto: { flex: 1, gap: 6 },
  marcoFoto: { position: "relative" },
  corazon: { position: "absolute", bottom: 14, right: 14 },
  producto: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 10,
  },
  detalles: { flexDirection: "row", alignItems: "center", gap: 8 },
  descripcion: { gap: 8, marginTop: 8 },
  resenas: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
  },
  opcion: { flexDirection: "row", alignItems: "center", gap: 12, marginTop: 8 },
  pie: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 18,
    paddingTop: 10,
  },
  pieTarjeta: {
    minHeight: 76,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 11,
    paddingHorizontal: 16,
    borderRadius: 30,
    elevation: 8,
    shadowColor: "#000000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
  },
  total: { gap: 5 },
});
