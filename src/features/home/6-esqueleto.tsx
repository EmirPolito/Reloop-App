import { Skeleton } from "heroui-native";
import { memo } from "react";
import { StyleSheet, View } from "react-native";

import { PRODUCT_GRID_GAP } from "@/constants/layout";
import { coloresTarjetaVendedor } from "@/features/perfil/components/TarjetaVendedor";
import { useAppTheme } from "@/features/shared/AppThemeProvider";
import { RADIO_TARJETA } from "./components/TarjetaPublicacion";

/** Filas de tarjetas mientras cargan las publicaciones */
const FILAS = 3;

/** Una tarjeta de carga: la foto a toda la tarjeta, la píldora arriba y los textos abajo */
function TarjetaEsqueleto({ cardWidth }: { cardWidth: number }) {
  const { isDark } = useAppTheme();
  const margen = cardWidth < 260 ? 6 : 8;
  return (
    <View
      style={[
        styles.tarjeta,
        {
          width: cardWidth,
          height: Math.round(cardWidth * 1.3),
          backgroundColor: isDark
            ? coloresTarjetaVendedor(true).fondo
            : "#F2F2F4",
        },
      ]}
    >
      <View style={[styles.encabezado, { margin: margen }]}>
        <Skeleton className="size-8 rounded-full" />
        <Skeleton className="h-2.5 w-1/2 rounded-md" />
      </View>
      <View style={[styles.pie, { padding: margen + 4 }]}>
        <Skeleton className="h-3 w-3/4 rounded-md" />
        <Skeleton className="h-2.5 w-2/5 rounded-md" />
      </View>
    </View>
  );
}

/**
 * Esqueleto de las publicaciones del inicio mientras cargan (el `Skeleton` de HeroUI, con su
 * brillo): tarjetas del mismo tamaño que las de verdad, de dos en dos.
 */
export const EsqueletoInicio = memo(function EsqueletoInicio({
  cardWidth,
}: {
  cardWidth: number;
}) {
  return (
    <View
      accessibilityLabel="Cargando publicaciones"
      accessibilityRole="progressbar"
      style={styles.contenedor}
    >
      {Array.from({ length: FILAS }, (_, fila) => (
        <View key={fila} style={styles.fila}>
          <TarjetaEsqueleto cardWidth={cardWidth} />
          <TarjetaEsqueleto cardWidth={cardWidth} />
        </View>
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  contenedor: { gap: 16 },
  fila: { flexDirection: "row", gap: PRODUCT_GRID_GAP },
  tarjeta: {
    borderRadius: RADIO_TARJETA,
    overflow: "hidden",
    justifyContent: "space-between",
  },
  encabezado: { flexDirection: "row", alignItems: "center", gap: 8 },
  pie: { gap: 8 },
});
