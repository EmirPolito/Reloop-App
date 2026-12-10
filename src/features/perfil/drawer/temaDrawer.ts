import { Easing } from "react-native-reanimated";

/* ========================================================================== */
/*  DISEÑO: una sola fuente de verdad                                         */
/* ========================================================================== */

export type Modo = "claro" | "oscuro";

export const PALETA = {
  claro: {
    campo: "#F2F2F2",
    tarjeta: "#F2F2F2",
    texto: "#101010",
    suave: "#A6A6A6",
    cursor: "#101010",
    activo: "#101010",
    sobreActivo: "#FFFFFF",
    cerrarFondo: "#F2F2F2",
  },
  // Neutros, sin el azul de antes: campos y tarjetas como las del perfil, y los botones un
  // poco más claros
  oscuro: {
    campo: "rgba(255,255,255,0.05)",
    tarjeta: "rgba(255,255,255,0.05)",
    texto: "#F8FAFC",
    suave: "#8996AB",
    cursor: "#F8FAFC",
    activo: "#0785FF",
    sobreActivo: "#FFFFFF",
    cerrarFondo: "rgba(255,255,255,0.1)",
  },
} as const;

/* Movimiento */
export const DURACION = 180;
export const EASE = Easing.out(Easing.cubic);
