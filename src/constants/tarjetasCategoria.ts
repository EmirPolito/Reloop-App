import type { CategoryId } from "@/features/marketplace/logica/tipos";

/** Cómo se ve la tarjeta de color de una categoría (crear publicación y búsqueda) */
interface TarjetaCategoria {
  /** Degradado de izquierda a derecha, como el banner de Premium del perfil */
  colores: [string, string];
  imagen: number;
  /** Cada imagen trae distinto margen transparente: así se ven parejas y centradas */
  medida: {
    width: number;
    height: number;
    marginTop?: number;
    marginLeft?: number;
  };
}

export const TARJETAS_CATEGORIA: Record<CategoryId, TarjetaCategoria> = {
  mascota: {
    colores: ["#7A4A2B", "#BC875C"],
    imagen: require("@/assets/images/crear-publicacion/adopciones.png"),
    medida: { width: 94, height: 141, marginTop: -7 },
  },
  cambio: {
    colores: ["#373B47", "#6E778C"],
    imagen: require("@/assets/images/crear-publicacion/intercambios.png"),
    medida: { width: 184, height: 110.5 },
  },
  donacion: {
    colores: ["#EC6F0C", "#FFA733"],
    imagen: require("@/assets/images/crear-publicacion/donaciones.png"),
    medida: { width: 116, height: 93 },
  },
  servicio: {
    colores: ["#6434EE", "#9B6BFF"],
    imagen: require("@/assets/images/crear-publicacion/servicios.png"),
    medida: { width: 139, height: 139, marginTop: 18 },
  },
  comida: {
    colores: ["#DE3337", "#FF6B5E"],
    imagen: require("@/assets/images/crear-publicacion/comidas.png"),
    medida: { width: 114, height: 114 },
  },
  venta: {
    colores: ["#2075FD", "#00AAFE"],
    imagen: require("@/assets/images/crear-publicacion/ventas.png"),
    medida: { width: 122, height: 122, marginLeft: 14 },
  },
};

/** El mismo orden de las categorías del inicio */
export const ORDEN_TARJETAS: readonly CategoryId[] = [
  "comida",
  "venta",
  "mascota",
  "servicio",
  "cambio",
  "donacion",
];
