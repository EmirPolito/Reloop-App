import { useMemo } from "react";
import { StyleSheet } from "react-native";

import { PRODUCT_GRID_GAP } from "@/constants/medidas";
import { useAppTheme } from "@/components/tema/ProveedorTema";

/**
 * Colores de las dos zonas del inicio: arriba (header y buscador) y abajo, la zona con la
 * curva (categorías, anuncios y publicaciones)
 */
export function coloresInicio(isDark: boolean) {
  return isDark
    ? {
        arriba: "#161616",
        abajo: "#222225",
        texto: "#F5F4FA",
        suave: "#A1A1AA",
        campo: "#26262A",
        tarjeta: "#2E2E33",
        acento: "#4DA3FF",
      }
    : {
        arriba: "#FFFFFF",
        abajo: "#F1F1F4",
        texto: "#23242C",
        suave: "#828690",
        campo: "#F1F1F4",
        tarjeta: "#FFFFFF",
        acento: "#2B8FF7",
      };
}

/** Estilos del inicio que dependen del tema (claro u oscuro) */
function crearEstilos(isDark: boolean) {
  return StyleSheet.create({
    // La lista: ancho completo hasta 760 y centrada
    lista: { flex: 1, width: "100%", maxWidth: 760, alignSelf: "center" },
    // Margen a los lados y espacio abajo para que el nav no tape la última publicación
    contenido: { width: "100%", paddingHorizontal: 16, paddingBottom: 96 },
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
    // "Todas las publicaciones" y, a la derecha, cuántas hay
    encabezadoSeccion: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      // Separado de las categorías
      marginTop: 24,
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
