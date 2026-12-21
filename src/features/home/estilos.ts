import { useMemo } from "react";
import { StyleSheet } from "react-native";

import { useAppTheme } from "@/components/tema/ProveedorTema";
import { PRODUCT_GRID_GAP } from "@/constants/medidas";

/**
 * Colores del inicio: `arriba` (el header) y `abajo` (el resto) son el mismo gris claro.
 */
export function coloresInicio(isDark: boolean) {
  return isDark
    ? {
        arriba: "#222225",
        abajo: "#222225",
        texto: "#F5F4FA",
        suave: "#A1A1AA",
        campo: "#2E2E33",
        tarjeta: "#2E2E33",
        acento: "#4DA3FF",
        /** Fondo de la categoría elegida */
        seleccion: "#2E2E33",
      }
    : {
        arriba: "#F7F7F9",
        abajo: "#F7F7F9",
        texto: "#23242C",
        suave: "#828690",
        campo: "#FFFFFF",
        tarjeta: "#FFFFFF",
        acento: "#2B8FF7",
        /** Fondo de la categoría elegida */
        seleccion: "#EBEBEF",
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
    // "Publicaciones destacadas"
    tituloSeccion: {
      color: isDark ? "#F5F4FA" : "#23242C",
      fontSize: 15.5,
      letterSpacing: -0.3,
    },
  });
}

/** Los estilos del inicio para el tema actual (se crean una vez por tema) */
export function useEstilosInicio() {
  const { isDark } = useAppTheme();
  return useMemo(() => crearEstilos(isDark), [isDark]);
}
