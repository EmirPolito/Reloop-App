/** Colores de la pantalla Premium, compartidos por sus secciones */
import { useWindowDimensions } from "react-native";

/** Debajo de este alto (p. ej. iPhone SE) todo va más junto para que quepa sin scroll */
const ALTO_PANTALLA_COMPACTA = 740;

export function usePantallaCompacta() {
  return useWindowDimensions().height < ALTO_PANTALLA_COMPACTA;
}

export const FONDO_OSCURO = "#050505";
export const BLANCO = "#FFFFFF";
export const TEXTO_HOJA = "#101010";
export const SUAVE_HOJA = "#6B6B6B";

/** El azul del botón principal: un poco más suave que el de la marca */
const AZUL_SUAVE = "#3A8EF2";

/** Colores del contenido: blancos sobre el negro en oscuro, oscuros sobre el blanco en claro */
export function temaPremium(isDark: boolean) {
  return isDark
    ? {
        fondo: FONDO_OSCURO,
        titulo: BLANCO,
        texto: "#E6ECF5",
        descripcion: "#A1A6AE",
        ejemplosFondo: "rgba(255,255,255,0.12)",
        ejemplosTexto: BLANCO,
        hoja: "transparent",
        cta: AZUL_SUAVE,
        ctaTexto: BLANCO,
        enlace: "rgba(255,255,255,0.75)",
      }
    : {
        fondo: BLANCO,
        titulo: TEXTO_HOJA,
        texto: "#2A2D33",
        descripcion: SUAVE_HOJA,
        ejemplosFondo: "#EEF0F3",
        ejemplosTexto: TEXTO_HOJA,
        hoja: BLANCO,
        cta: AZUL_SUAVE,
        ctaTexto: BLANCO,
        enlace: SUAVE_HOJA,
      };
}

export type TemaPremium = ReturnType<typeof temaPremium>;
