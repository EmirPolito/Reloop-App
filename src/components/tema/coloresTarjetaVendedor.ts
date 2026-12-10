/** Colores de la tarjeta según el tema */
export function coloresTarjetaVendedor(isDark: boolean) {
  const fondo = isDark ? "#1A1C20" : "#FFFFFF";
  const texto = isDark ? "claro" : "oscuro";
  const principal = texto === "claro" ? "#FFFFFF" : "#101010";

  return {
    fondo,
    principal,
    suave: texto === "claro" ? "rgba(255,255,255,0.7)" : "rgba(16,16,16,0.55)",
  };
}
