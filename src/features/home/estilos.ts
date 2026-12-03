import { useMemo } from "react";
import { StyleSheet } from "react-native";

import { PRODUCT_GRID_GAP } from "@/constants/layout";
import { useAppTheme } from "@/features/shared/AppThemeProvider";

/** Estilos del inicio que dependen del tema (claro u oscuro) */
function crearEstilos(isDark: boolean) {
  return StyleSheet.create({
    // La lista: ancho completo hasta 760 y centrada
    lista: { flex: 1, width: "100%", maxWidth: 760, alignSelf: "center" },
    // Margen a los lados y espacio abajo para que el nav no tape la última publicación
    contenido: { width: "100%", paddingHorizontal: 16, paddingBottom: 120 },
    // Dos publicaciones sueltas lado a lado
    filaPublicaciones: {
      width: "100%",
      flexDirection: "row",
      alignItems: "stretch",
      gap: PRODUCT_GRID_GAP,
      marginBottom: 14,
    },
    // La tarjeta grande ocupa todo el ancho (mide sus fotos según su ancho)
    filaVendedor: { width: "100%", marginBottom: 17 },
    logo: { width: 98, height: 31.5 },
    // "Todas las publicaciones" y, a la derecha, cuántas hay
    encabezadoSeccion: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      // Debajo de las píldoras (ya traen su aire abajo)
      marginTop: 4,
      // Separado de las publicaciones
      marginBottom: 26,
    },
    tituloSeccion: {
      color: isDark ? "#F5F4FA" : "#23242C",
      fontSize: 15.5,
      letterSpacing: -0.3,
    },
    // "Todas las" en peso normal; "publicaciones" en negritas
    tituloSeccionSuave: { fontFamily: "Inter_400Regular", fontWeight: "400" },
  });
}

/** Los estilos del inicio para el tema actual (se crean una vez por tema) */
export function useEstilosInicio() {
  const { isDark } = useAppTheme();
  return useMemo(() => crearEstilos(isDark), [isDark]);
}
