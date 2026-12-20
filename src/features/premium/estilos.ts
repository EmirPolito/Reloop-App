/** Colores de la pantalla Premium, compartidos por sus secciones */

export const FONDO_OSCURO = "#050505";
/** Azul pálido de base del fondo claro (cielo) */
export const FONDO_CIELO = "#DCEEFF";
export const BLANCO = "#FFFFFF";
export const TEXTO_HOJA = "#101010";
export const SUAVE_HOJA = "#6B6B6B";

/** Colores del contenido sobre el fondo: blancos en oscuro, azul marino sobre el cielo claro */
export function temaPremium(isDark: boolean) {
  return isDark
    ? {
        titulo: BLANCO,
        texto: "#E6ECF5",
        descripcion: "#DCE4F0",
        palomita: "#4D9DFF",
        insignia: "#00aeffff",
        cerrarFondo: "rgba(255,255,255,0.1)",
        cerrarIcono: BLANCO,
        ejemplosFondo: "rgba(255,255,255,0.12)",
        ejemplosBorde: "transparent",
        ejemplosTexto: BLANCO,
        hoja: "transparent",
        cta: "#1673E8",
        enlace: "rgba(255,255,255,0.75)",
      }
    : {
        titulo: "#0A1F44",
        texto: "#1E3A5F",
        descripcion: "#3D5A80",
        palomita: "#1673E8",
        insignia: "#1E8BFF",
        cerrarFondo: "rgba(255,255,255,0.6)",
        cerrarIcono: "#0A1F44",
        ejemplosFondo: "rgba(255,255,255,0.55)",
        ejemplosBorde: "rgba(255,255,255,0.9)",
        ejemplosTexto: "#0A1F44",
        hoja: BLANCO,
        cta: TEXTO_HOJA,
        enlace: SUAVE_HOJA,
      };
}

export type TemaPremium = ReturnType<typeof temaPremium>;
