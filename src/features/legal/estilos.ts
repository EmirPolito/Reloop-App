/** Colores del texto de los documentos legales, compartidos por sus secciones */
export function coloresLegal(isDark: boolean) {
  return {
    texto: isDark ? "#F1F5F9" : "#101010",
    // En oscuro, claro pero no tanto (el gris azulado de antes casi no se leía)
    suave: isDark ? "#C4C7CC" : "#6B6B6B",
  };
}
